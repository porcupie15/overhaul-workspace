const initialized=new WeakMap();
async function rows(db,sql){return (await db.prepare(sql).all()).results;}
export async function ensureGuidedSchema(db){
 if(initialized.has(db))return initialized.get(db);
 const operation=(async()=>{
  const columns=await rows(db,'PRAGMA table_info(projects)');
  if(!columns.length)return; // First-run schema is installed with standard migrations.
  if(!columns.some(c=>c.name==='workflow_enabled')){
   try{await db.prepare('ALTER TABLE projects ADD COLUMN workflow_enabled INTEGER NOT NULL DEFAULT 0 CHECK (workflow_enabled IN (0,1))').run();}
   catch(error){if(!(await rows(db,'PRAGMA table_info(projects)')).some(c=>c.name==='workflow_enabled'))throw error;}
  }
  await db.prepare('CREATE TABLE IF NOT EXISTS onsite_part_flow (project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,part_id TEXT NOT NULL REFERENCES parts(id) ON DELETE CASCADE,data TEXT NOT NULL,mutation TEXT NOT NULL,PRIMARY KEY(project_id,part_id))').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS manpower_plans (project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,revision INTEGER NOT NULL,data TEXT NOT NULL,mutation TEXT NOT NULL)').run();
 })();initialized.set(db,operation);try{await operation;}catch(error){initialized.delete(db);throw error;}
}
export async function schemaReady(db){const tables=new Set((await rows(db,"SELECT name FROM sqlite_master WHERE type='table'")).map(r=>r.name));return ['projects','parts','issues','work_tasks','task_progress','part_totals','history_entities','project_timeline_notes','onsite_part_flow','manpower_plans'].every(t=>tables.has(t));}
