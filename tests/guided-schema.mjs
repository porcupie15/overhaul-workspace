import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ensureGuidedSchema,schemaReady} from '../lib/guided-schema.mjs';
const native=new DatabaseSync(':memory:');native.exec("PRAGMA foreign_keys=ON;CREATE TABLE projects(id TEXT PRIMARY KEY,name TEXT);CREATE TABLE parts(id TEXT PRIMARY KEY,project_id TEXT,data TEXT);INSERT INTO projects VALUES('existing','Do not replace');INSERT INTO parts VALUES('p','existing','{\"quantity\":0}');");
const db={prepare(sql){return {async all(){return {results:native.prepare(sql).all()};},async run(){return {meta:{changes:Number(native.prepare(sql).run().changes)}};}};}};
await ensureGuidedSchema(db);await ensureGuidedSchema(db);
assert.equal(native.prepare("SELECT name FROM projects WHERE id='existing'").get().name,'Do not replace');assert.equal(native.prepare("SELECT data FROM parts WHERE id='p'").get().data,'{"quantity":0}');assert.equal(native.prepare("SELECT workflow_enabled FROM projects WHERE id='existing'").get().workflow_enabled,0);
assert(native.prepare("SELECT name FROM sqlite_master WHERE name='onsite_part_flow'").get());assert(native.prepare("SELECT name FROM sqlite_master WHERE name='manpower_plans'").get());assert.equal(await schemaReady(db),false);assert.deepEqual(native.prepare('PRAGMA foreign_key_check').all(),[]);
console.log('PASS additive guided schema on populated legacy database; default opt-out, byte values retained, idempotent and missing-base-schema health.');
