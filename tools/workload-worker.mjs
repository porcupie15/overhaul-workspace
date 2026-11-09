// Local-only benchmark entrypoint. Never deploy this diagnostic Worker.
import {handleApi} from '../lib/server.mjs';
import {handleApi as baseline} from '../.sites-runtime/baseline/server.mjs';
let metrics={rowsRead:0,rowsWritten:0,queries:0};
const databases=new WeakMap();
function measured(raw){
 if(databases.has(raw))return databases.get(raw);
 const count=r=>{metrics.rowsRead+=r.meta?.rows_read||0;metrics.rowsWritten+=r.meta?.rows_written||0;metrics.queries++;return r;};
 const statement=stmt=>({raw:stmt,bind(...v){return statement(stmt.bind(...v));},async all(){return count(await stmt.all());},async first(){return (await this.all()).results[0]||null;},async run(){return count(await stmt.run());}});
 const proxy={prepare:sql=>statement(raw.prepare(sql)),async batch(stmts){return (await raw.batch(stmts.map(s=>s.raw))).map(count);}};
 databases.set(raw,proxy);return proxy;
}
export default {async fetch(request,env){const path=new URL(request.url).pathname;
 if(path==='/__metrics/reset'){metrics={rowsRead:0,rowsWritten:0,queries:0};return Response.json({ok:true});}
 if(path==='/__metrics')return Response.json(metrics);
 const old=path.startsWith('/baseline/'),segments=path.replace(/^\/(baseline\/)?api\//,'').split('/');
 return (old?baseline:handleApi)(request,{...env,DB:measured(env.DB)},segments);
}};
