import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildWorkbookBytes} from '../lib/files.mjs';
import {DatabaseSync} from 'node:sqlite';
import {handleApi} from '../lib/server.mjs';
const id=crypto.randomUUID();
import {bangkokDate} from '../lib/work-domain.mjs';
import {buildPrintReport,buildDailyProgressReport} from '../lib/print-report.mjs';

const sqlite=new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON;');
const migrations=new URL('../drizzle/',import.meta.url);
for(const file of readdirSync(migrations).filter(file=>file.endsWith('.sql')).sort()){
 sqlite.exec(readFileSync(new URL(file,migrations),'utf8'));
}
class Statement{
 constructor(sql,args=[]){this.sql=sql;this.args=args;}
 bind(...args){return new Statement(this.sql,args);}
 async all(){return {results:sqlite.prepare(this.sql).all(...this.args)};}
 async first(){return sqlite.prepare(this.sql).get(...this.args)||null;}
 async run(){return this.runSync();}
 runSync(){return {meta:{changes:Number(sqlite.prepare(this.sql).run(...this.args).changes)}};}
}
const binaryObjects=new Map();
const bucket={async put(key,bytes,options={}){binaryObjects.set(key,{bytes:new Uint8Array(bytes),httpMetadata:options.httpMetadata});},async get(key){const o=binaryObjects.get(key);return o?{body:o.bytes,httpMetadata:o.httpMetadata}:null;},async delete(key){binaryObjects.delete(key);}};
const env={BUCKET:bucket,BOOTSTRAP_TOKEN:'qa-fixture-only',DB:{
 prepare:sql=>new Statement(sql),
 async batch(statements){
  sqlite.exec('BEGIN IMMEDIATE');
  try{const result=statements.map(statement=>statement.runSync());sqlite.exec('COMMIT');return result;}
  catch(error){sqlite.exec('ROLLBACK');throw error;}
 }
}};
const origin='https://synthetic-acceptance.test';
let requests=0;
async function call(path,{method='GET',body,session,status=200}={}){
 const headers={origin,...(body instanceof FormData?{}:{'content-type':'application/json'}),...(session?{cookie:session.cookie,'x-csrf-token':session.csrf}:{})};
 const url=new URL('/api/'+path,origin);
 const response=await handleApi(new Request(url,{method,headers,body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)}),env,url.pathname.slice(5).split('/'));
 const data=await response.json();
 requests++;
 assert.equal(response.status,status,method+' '+path+': '+JSON.stringify(data));
 return {...data,cookie:response.headers.get('set-cookie')?.split(';')[0]};
}

export {call,sqlite,env,requests};
