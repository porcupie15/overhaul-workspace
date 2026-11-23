import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { createD1CompatibleDatabase } from '../lib/turso-database.mjs';
import { applicationDatabase } from '../lib/database.mjs';
import { handleApi } from '../lib/server.mjs';

const client = createClient({ url: 'file::memory:', intMode: 'number' });
const db = createD1CompatibleDatabase(client);
try {
  await client.execute('CREATE TABLE records(id INTEGER PRIMARY KEY, version INTEGER NOT NULL, label TEXT UNIQUE)');
  await client.execute('CREATE TABLE audit(record_id INTEGER, label TEXT)');
  await db.prepare('INSERT INTO records VALUES(?,?,?)').bind(1, 1, 'original').run();
  const save = version => db.batch([
    db.prepare('UPDATE records SET version=version+1,label=? WHERE id=? AND version=?').bind('saved', 1, version),
    db.prepare('INSERT INTO audit SELECT ?,? WHERE changes()=1').bind(1, 'saved'),
  ]);
  assert.equal((await save(1))[0].meta.changes, 1);
  assert.equal((await save(1))[0].meta.changes, 0);
  assert.equal(await db.prepare('SELECT COUNT(*) n FROM audit').first('n'), 1, 'stale saves cannot create audit entries');
  const row = await db.prepare('SELECT * FROM records WHERE id=?').bind(1).first();
  assert.deepEqual(row, { id: 1, version: 2, label: 'saved' });
  assert.equal(await db.prepare('SELECT * FROM records WHERE id=999').first(), null);
  await assert.rejects(db.batch([
    db.prepare('UPDATE records SET label=? WHERE id=?').bind('must rollback', 1),
    db.prepare('INSERT INTO records VALUES(?,?,?)').bind(1, 1, 'duplicate'),
  ]));
  assert.equal(await db.prepare('SELECT label FROM records WHERE id=1').first('label'), 'saved');
  assert.deepEqual((await db.prepare('SELECT value FROM json_each(?)').bind('["a","b"]').all()).results, [{ value: 'a' }, { value: 'b' }]);
  assert.deepEqual(await db.batch([]), []);
  const other = createD1CompatibleDatabase(client);
  await assert.rejects(db.batch([other.prepare('SELECT 1')]), /another database/);
  assert.equal(applicationDatabase({ DB: db }).db, db);
  assert.throws(() => applicationDatabase({ DB: db, DATABASE_PROVIDER: 'turso' }), /missing/);
  assert.throws(() => applicationDatabase({ DATABASE_PROVIDER: 'turso', TURSO_DATABASE_URL: 'http://insecure.test', TURSO_AUTH_TOKEN: 'test-only' }), /secure/);
  const request = new Request('https://overhaul.test/api/meta');
  assert.equal((await handleApi(request, {}, ['meta'])).status, 503);
  assert.equal((await handleApi(request, { DB: db, DATABASE_PROVIDER: 'turso' }, ['meta'])).status, 503, 'missing Turso configuration cannot silently use D1');
  console.log('Turso adapter: transactions, stale updates, rollback, JSON, result conversion and provider selection passed.');
} finally { client.close(); }
