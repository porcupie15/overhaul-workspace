ALTER TABLE sites ADD COLUMN deleted_at TEXT;
ALTER TABLE engineer_users ADD COLUMN all_sites INTEGER NOT NULL DEFAULT 1;
ALTER TABLE engineer_users ADD COLUMN sites TEXT NOT NULL DEFAULT '[]';
ALTER TABLE customer_companies ADD COLUMN all_sites INTEGER NOT NULL DEFAULT 1;
ALTER TABLE customer_companies ADD COLUMN sites TEXT NOT NULL DEFAULT '[]';
CREATE TABLE parts_catalog(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,material TEXT NOT NULL,designation TEXT NOT NULL,category TEXT NOT NULL,data TEXT NOT NULL,source_key TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(project_id,source_key));
CREATE INDEX catalog_project_machine ON parts_catalog(project_id,machine,material);
INSERT OR IGNORE INTO parts_catalog(id,project_id,machine,material,designation,category,data,source_key,created_at)
 SELECT id,project_id,json_extract(data,'$.machine'),json_extract(data,'$.material'),json_extract(data,'$.designation'),json_extract(data,'$.category'),data,
 json_array(COALESCE(json_extract(data,'$.source_file'),''),json_extract(data,'$.source_row'),json_extract(data,'$.machine'),json_extract(data,'$.material'),COALESCE(json_extract(data,'$.order_no'),''),COALESCE(json_extract(data,'$.order_pos'),'')),CURRENT_TIMESTAMP FROM parts;
CREATE TABLE work_tasks(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,title TEXT NOT NULL,owner_key TEXT NOT NULL,owner TEXT NOT NULL,start_date TEXT NOT NULL,planned_days INTEGER NOT NULL CHECK(planned_days BETWEEN 1 AND 366),baseline_start TEXT NOT NULL,baseline_days INTEGER NOT NULL,progress REAL NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),completed_date TEXT,plan_changes INTEGER NOT NULL DEFAULT 0,late_plan INTEGER NOT NULL DEFAULT 0,version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE INDEX work_tasks_project_machine ON work_tasks(project_id,machine,owner_key);
CREATE TABLE task_progress(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),task_id TEXT NOT NULL REFERENCES work_tasks(id),report_date TEXT NOT NULL,progress REAL NOT NULL CHECK(progress BETWEEN 0 AND 100),recorded_by TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(task_id,report_date));
CREATE INDEX task_progress_date ON task_progress(task_id,report_date DESC);
CREATE TABLE task_plan_history(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),task_id TEXT NOT NULL REFERENCES work_tasks(id),previous_start TEXT NOT NULL,previous_days INTEGER NOT NULL,new_start TEXT NOT NULL,new_days INTEGER NOT NULL,changed_by TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE work_entries(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,owner_key TEXT NOT NULL,owner TEXT NOT NULL,report_date TEXT NOT NULL,internal_comment TEXT NOT NULL DEFAULT '',external_comment TEXT NOT NULL DEFAULT '',version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(project_id,machine,owner_key,report_date));
CREATE INDEX work_entries_project_date ON work_entries(project_id,machine,report_date DESC);
CREATE TABLE part_recommendations(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,catalog_id TEXT REFERENCES parts_catalog(id),material TEXT NOT NULL,designation TEXT NOT NULL,quantity REAL NOT NULL CHECK(quantity>0),reason TEXT NOT NULL,owner_key TEXT NOT NULL,created_by TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'Requested' CHECK(status IN ('Requested','Ordered','Delivered')),version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE INDEX recommendations_project_machine ON part_recommendations(project_id,machine,created_at DESC);
CREATE TABLE work_photos(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),entry_id TEXT NOT NULL REFERENCES work_entries(id),object_key TEXT NOT NULL UNIQUE,content_type TEXT NOT NULL,customer_visible INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL);
CREATE INDEX work_photos_entry ON work_photos(entry_id);
