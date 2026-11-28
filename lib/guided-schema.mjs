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
  if(!columns.some(c=>c.name==='closeout_override_id')){
   try{await db.prepare('ALTER TABLE projects ADD COLUMN closeout_override_id TEXT').run();}
   catch(error){if(!(await rows(db,'PRAGMA table_info(projects)')).some(c=>c.name==='closeout_override_id'))throw error;}
  }
  await db.prepare('CREATE TABLE IF NOT EXISTS project_closeout_overrides (id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,actor TEXT NOT NULL,reason TEXT NOT NULL,snapshot TEXT NOT NULL,created_at TEXT NOT NULL)').run();
  await db.prepare('UPDATE projects SET workflow_enabled=1,revision=revision+1 WHERE workflow_enabled=0').run();
  await db.prepare("CREATE TRIGGER IF NOT EXISTS projects_workflow_always_on_insert AFTER INSERT ON projects WHEN NEW.workflow_enabled=0 BEGIN UPDATE projects SET workflow_enabled=1 WHERE id=NEW.id; END").run();
  await db.prepare("CREATE TRIGGER IF NOT EXISTS projects_workflow_no_disable BEFORE UPDATE OF workflow_enabled ON projects WHEN NEW.workflow_enabled=0 BEGIN SELECT RAISE(ABORT,'Guided workflow must remain enabled'); END").run();
  await db.prepare('CREATE TABLE IF NOT EXISTS onsite_part_flow (project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,part_id TEXT NOT NULL REFERENCES parts(id) ON DELETE CASCADE,data TEXT NOT NULL,mutation TEXT NOT NULL,PRIMARY KEY(project_id,part_id))').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS manpower_plans (project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,revision INTEGER NOT NULL,data TEXT NOT NULL,mutation TEXT NOT NULL)').run();
 })();initialized.set(db,operation);try{await operation;}catch(error){initialized.delete(db);throw error;}
}
export async function schemaReady(db){const tables=new Set((await rows(db,"SELECT name FROM sqlite_master WHERE type='table'")).map(r=>r.name));return ['projects','parts','issues','work_tasks','task_progress','part_totals','history_entities','project_timeline_notes','onsite_part_flow','manpower_plans'].every(t=>tables.has(t));}
