// Local-only benchmark entrypoint. Never deploy this diagnostic Worker.
import {handleApi} from '../lib/server.mjs';
import {handleApi as baseline} from '../.sites-runtime/baseline/server.mjs';
import {clearReadCache} from '../lib/dashboard.mjs';
let metrics={rowsRead:0,rowsWritten:0,queries:0};
const profile=new Map();
const databases=new WeakMap();
function measured(raw){
 if(databases.has(raw))return databases.get(raw);
 const count=(r,sql)=>{metrics.rowsRead+=r.meta?.rows_read||0;metrics.rowsWritten+=r.meta?.rows_written||0;metrics.queries++;const m=profile.get(sql)||{sql,queries:0,rowsRead:0,rowsWritten:0};m.queries++;m.rowsRead+=r.meta?.rows_read||0;m.rowsWritten+=r.meta?.rows_written||0;profile.set(sql,m);return r;};
 const statement=(stmt,sql)=>({raw:stmt,sql,bind(...v){return statement(stmt.bind(...v),sql);},async all(){return count(await stmt.all(),sql);},async first(){return (await this.all()).results[0]||null;},async run(){return count(await stmt.run(),sql);}});
 const proxy={prepare:sql=>statement(raw.prepare(sql),sql),async batch(stmts){return (await raw.batch(stmts.map(s=>s.raw))).map((r,i)=>count(r,stmts[i].sql));}};
 databases.set(raw,proxy);return proxy;
}
export default {async fetch(request,env){const path=new URL(request.url).pathname;
 if(path==='/__cache/clear'){clearReadCache(measured(env.DB));return Response.json({ok:true});}
 if(path==='/__metrics/reset'){metrics={rowsRead:0,rowsWritten:0,queries:0};profile.clear();return Response.json({ok:true});}
 if(path==='/__queries')return Response.json([...profile.values()].sort((a,b)=>b.rowsRead-a.rowsRead).slice(0,15));
 if(path==='/__metrics')return Response.json(metrics);
 const old=path.startsWith('/baseline/'),segments=path.replace(/^\/(baseline\/)?api\//,'').split('/');
 return (old?baseline:handleApi)(request,{...env,DB:measured(env.DB)},segments);
}};
