// Request-local counters; shared result caches use the underlying DB identity.
// Neither query text, bind values, credentials nor personal data are logged.
export function measuredDatabase(raw){
 const metrics={rowsRead:0,rowsWritten:0,queries:0};
 const count=r=>{metrics.rowsRead+=r.meta?.rows_read||0;metrics.rowsWritten+=r.meta?.rows_written||0;metrics.queries++;return r;};
 const wrap=stmt=>({raw:stmt,bind(...args){return wrap(stmt.bind(...args));},async all(){return count(await stmt.all());},async first(column){const r=(await this.all()).results?.[0];return r?(column?r[column]:r):null;},async run(){return count(await stmt.run());}});
 const db={cacheIdentity:raw,prepare:sql=>wrap(raw.prepare(sql)),async batch(statements){return (await raw.batch(statements.map(s=>s.raw))).map(count);}};
 return {db,metrics};
}
