// D1's subset used by this application, backed by libSQL. Never retry writes
// against a second database: that could split the project's state.
function jsonValue(value) {
  if (typeof value === 'bigint') {
    const number = Number(value);
    if (!Number.isSafeInteger(number)) throw new Error('Database integer exceeds the safe JSON range.');
    return number;
  }
  if (value instanceof ArrayBuffer) return Array.from(new Uint8Array(value));
  if (ArrayBuffer.isView(value)) return Array.from(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
  return value;
}

function resultSet(result) {
  return {
    success: true,
    results: result.rows.map(row => Object.fromEntries(result.columns.map((column, index) => [column, jsonValue(row[index])]))),
    // rowsAffected is not the number of scanned/billed rows. Leave those metrics
    // absent rather than reporting inaccurate D1 usage for Turso.
    meta: { changes: result.rowsAffected },
  };
}

export function createD1CompatibleDatabase(client) {
  const owner = Symbol('database');
  class Statement {
    constructor(sql, args = []) { this.sql = sql; this.args = args; this.owner = owner; }
    bind(...args) { return new Statement(this.sql, args.map(value => typeof value === 'boolean' ? Number(value) : value)); }
    async all() { return resultSet(await client.execute({ sql: this.sql, args: this.args })); }
    async run() { return this.all(); }
    async first(column) {
      const row = (await this.all()).results[0];
      if (!row) return null;
      if (column === undefined) return row;
      if (!Object.hasOwn(row, column)) throw new Error('Requested result column does not exist.');
      return row[column];
    }
  }
  return {
    prepare(sql) { return new Statement(sql); },
    async batch(statements) {
      if (!statements.length) return [];
      if (statements.some(statement => statement.owner !== owner)) throw new Error('Batch contains a statement from another database.');
      // A single write batch preserves changes() dependencies and rolls back
      // every statement if one fails. Promise.all is not equivalent.
      const results = await client.batch(statements.map(({ sql, args }) => ({ sql, args })), 'write');
      return results.map(resultSet);
    },
  };
}
