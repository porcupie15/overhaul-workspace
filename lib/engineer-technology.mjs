import {check} from './domain.mjs';

const schema=new WeakMap();
export function ensureEngineerTechnology(db){
 const key=db.cacheIdentity||db;
 if(!schema.has(key))schema.set(key,db.prepare(`CREATE TABLE IF NOT EXISTS engineer_technologies(
  username TEXT PRIMARY KEY REFERENCES engineer_users(username) ON DELETE CASCADE,
  technology_id TEXT NOT NULL REFERENCES machine_types(id)
 )`).run().catch(error=>{schema.delete(key);throw error;}));
 return schema.get(key);
}

export async function engineerTechnologyChange(db,username,technology){
 if(technology===undefined)return [];
 await ensureEngineerTechnology(db);
 if(technology===null||technology==='')return [db.prepare('DELETE FROM engineer_technologies WHERE username=?').bind(username)];
 check(typeof technology==='string'&&await db.prepare(`SELECT id FROM machine_types WHERE id=? AND
  (active=1 OR id=(SELECT technology_id FROM engineer_technologies WHERE username=?))`).bind(technology,username).first(),'Choose an enabled technology.');
 return [db.prepare(`INSERT INTO engineer_technologies(username,technology_id) VALUES(?,?)
  ON CONFLICT(username) DO UPDATE SET technology_id=excluded.technology_id`).bind(username,technology)];
}
