// Add the Model field and preserve it in machine classification history.
const statements=[
 "ALTER TABLE project_machine_types ADD COLUMN model TEXT NOT NULL DEFAULT ''",
 "DROP TRIGGER IF EXISTS capture_project_machine_types_insert",
 "CREATE TRIGGER capture_project_machine_types_insert AFTER INSERT ON project_machine_types BEGIN INSERT INTO record_history(project_id,kind,entity_id,snapshot) VALUES(new.project_id,'project_machine_types',new.machine,json_object('project_id',new.project_id,'machine',new.machine,'model',new.model,'type_id',new.type_id,'version',new.version,'updated_at',new.updated_at,'type_name',(SELECT name FROM machine_types WHERE id=new.type_id))); END",
 "DROP TRIGGER IF EXISTS capture_project_machine_types_update",
 "CREATE TRIGGER capture_project_machine_types_update AFTER UPDATE ON project_machine_types WHEN json_object('project_id',old.project_id,'machine',old.machine,'model',old.model,'type_id',old.type_id,'version',old.version,'updated_at',old.updated_at,'type_name',(SELECT name FROM machine_types WHERE id=old.type_id))!=json_object('project_id',new.project_id,'machine',new.machine,'model',new.model,'type_id',new.type_id,'version',new.version,'updated_at',new.updated_at,'type_name',(SELECT name FROM machine_types WHERE id=new.type_id)) BEGIN INSERT INTO record_history(project_id,kind,entity_id,snapshot) VALUES(new.project_id,'project_machine_types',new.machine,json_object('project_id',new.project_id,'machine',new.machine,'model',new.model,'type_id',new.type_id,'version',new.version,'updated_at',new.updated_at,'type_name',(SELECT name FROM machine_types WHERE id=new.type_id))); END",
 "DROP TRIGGER IF EXISTS capture_type_rename",
 "CREATE TRIGGER capture_type_rename AFTER UPDATE OF name ON machine_types WHEN old.name!=new.name BEGIN INSERT INTO record_history(project_id,kind,entity_id,snapshot) SELECT p.project_id,'project_machine_types',p.machine,json_object('project_id',p.project_id,'machine',p.machine,'model',p.model,'type_id',p.type_id,'type_name',new.name,'version',p.version,'updated_at',strftime('%Y-%m-%dT%H:%M:%fZ','now')) FROM project_machine_types p WHERE p.type_id=new.id; UPDATE projects SET revision=revision+1 WHERE id IN (SELECT project_id FROM project_machine_types WHERE type_id=new.id); END"
];
const pending=new WeakMap();

// Existing installations can adopt the additive schema from Manage machines.
export function ensureMachineModels(db){
 const key=db.cacheIdentity||db;
 if(!pending.has(key))pending.set(key,(async()=>{
  const ready=async()=>Boolean(await db.prepare("SELECT 1 FROM pragma_table_info('project_machine_types') WHERE name='model'").first());
  if(await ready())return;
  try{await db.batch(statements.map(sql=>db.prepare(sql)));}
  catch(error){if(!await ready())throw error;}
 })().catch(error=>{pending.delete(key);throw error;}));
 return pending.get(key);
}
