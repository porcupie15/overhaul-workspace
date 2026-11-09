-- Effective schema after migrations 0000 through 0012. Structure only; no data.

CREATE VIEW issue_part_sources AS
 SELECT id,project_id,data,'checklist' AS source_kind FROM parts
 UNION ALL SELECT id,project_id,data,'catalogue' AS source_kind FROM parts_catalog c WHERE NOT EXISTS(SELECT 1 FROM parts p WHERE p.id=c.id);

CREATE TABLE `admin_recovery` (
	`code_hash` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`used_at` text,
	`claim` text
);

CREATE TABLE attachments (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(id),
  checklist_item_id TEXT REFERENCES parts(id),
  uploaded_by TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp','application/pdf')),
  size_bytes INTEGER NOT NULL CHECK(size_bytes>0 AND size_bytes<=10485760),
  customer_visible INTEGER NOT NULL DEFAULT 0 CHECK(customer_visible IN (0,1)),
  created_at TEXT NOT NULL
);

CREATE TABLE `audit` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text,
	`entity_id` text,
	`action` text NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`detail` text NOT NULL,
	`created_at` text NOT NULL
);

CREATE TABLE customer_companies(id TEXT PRIMARY KEY,name TEXT NOT NULL,company_key TEXT NOT NULL UNIQUE,password TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,all_projects INTEGER NOT NULL DEFAULT 0,projects TEXT NOT NULL DEFAULT '[]',version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL, all_sites INTEGER NOT NULL DEFAULT 1, sites TEXT NOT NULL DEFAULT '[]');

CREATE TABLE `engineer_users` (
	`username` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
, `all_machines` integer DEFAULT 1 NOT NULL, `machines` text DEFAULT '[]' NOT NULL, all_projects integer NOT NULL DEFAULT 1, projects text NOT NULL DEFAULT '[]', password text, all_sites INTEGER NOT NULL DEFAULT 1, sites TEXT NOT NULL DEFAULT '[]');

CREATE TABLE `file_cleanup` (
	`key` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL
);

CREATE TABLE import_backups (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), name TEXT NOT NULL, machine TEXT NOT NULL, digest TEXT NOT NULL, object_key TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL);

CREATE TABLE "issues"(id TEXT PRIMARY KEY NOT NULL,project_id TEXT NOT NULL REFERENCES projects(id),part_id TEXT NOT NULL,checklist_part_id TEXT REFERENCES parts(id),catalog_part_id TEXT REFERENCES parts_catalog(id),data TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 1,owner TEXT NOT NULL,modified_at TEXT NOT NULL,mutation TEXT NOT NULL,
 CHECK((checklist_part_id=part_id AND catalog_part_id IS NULL) OR (catalog_part_id=part_id AND checklist_part_id IS NULL)),
 CHECK(checklist_part_id IS NOT NULL OR catalog_part_id IS NOT NULL));

CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`data` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`owner` text NOT NULL,
	`modified_at` text NOT NULL,
	`mutation` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE part_recommendations(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,catalog_id TEXT REFERENCES parts_catalog(id),material TEXT NOT NULL,designation TEXT NOT NULL,quantity REAL NOT NULL CHECK(quantity>0),reason TEXT NOT NULL,owner_key TEXT NOT NULL,created_by TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'Requested' CHECK(status IN ('Requested','Ordered','Delivered')),version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL, task_id TEXT REFERENCES work_tasks(id));

CREATE TABLE `parts` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`data` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`owner` text DEFAULT '' NOT NULL,
	`modified_at` text DEFAULT '' NOT NULL,
	`mutation` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action
);

CREATE TABLE parts_catalog(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,material TEXT NOT NULL,designation TEXT NOT NULL,category TEXT NOT NULL,data TEXT NOT NULL,source_key TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(project_id,source_key));

CREATE TABLE project_timeline_notes(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),at_time TEXT NOT NULL,comment TEXT NOT NULL,customer_visible INTEGER NOT NULL DEFAULT 1,version INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL,updated_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);

CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`status` text DEFAULT 'Active' NOT NULL,
	`customer_visible` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`created_by` text NOT NULL,
	`updated_by` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text
, removed_machines TEXT NOT NULL DEFAULT '[]', site_id TEXT REFERENCES sites(id));

CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`expires_at` integer NOT NULL
);

CREATE TABLE `role_credentials` (
	`role` text PRIMARY KEY NOT NULL,
	`password` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`updated_at` text NOT NULL
, customer_managed INTEGER NOT NULL DEFAULT 0);

CREATE TABLE `sessions` (
	`token` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`name` text NOT NULL,
	`role_version` integer NOT NULL,
	`csrf` text NOT NULL,
	`expires_at` integer NOT NULL
, company_id TEXT, company TEXT NOT NULL DEFAULT '', company_version INTEGER, last_seen INTEGER NOT NULL DEFAULT 0, project_id TEXT NOT NULL DEFAULT '', machine TEXT NOT NULL DEFAULT '');

CREATE TABLE sites (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 name_key TEXT NOT NULL UNIQUE,
 version INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
, deleted_at TEXT);

CREATE TABLE task_plan_history(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),task_id TEXT NOT NULL REFERENCES work_tasks(id),previous_start TEXT NOT NULL,previous_days INTEGER NOT NULL,new_start TEXT NOT NULL,new_days INTEGER NOT NULL,changed_by TEXT NOT NULL,created_at TEXT NOT NULL);

CREATE TABLE task_progress(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),task_id TEXT NOT NULL REFERENCES work_tasks(id),report_date TEXT NOT NULL,progress REAL NOT NULL CHECK(progress BETWEEN 0 AND 100),recorded_by TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(task_id,report_date));

CREATE TABLE "work_entries"(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,task_id TEXT REFERENCES work_tasks(id),owner_key TEXT NOT NULL,owner TEXT NOT NULL,report_date TEXT NOT NULL,internal_comment TEXT NOT NULL DEFAULT '',external_comment TEXT NOT NULL DEFAULT '',version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);

CREATE TABLE "work_photos"(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),entry_id TEXT NOT NULL REFERENCES "work_entries"(id),object_key TEXT NOT NULL UNIQUE,content_type TEXT NOT NULL,customer_visible INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL, deleted_at TEXT);

CREATE TABLE work_score_history(project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,report_date TEXT NOT NULL,percentage REAL NOT NULL CHECK(percentage BETWEEN 0 AND 100),PRIMARY KEY(project_id,machine,report_date));

CREATE TABLE work_tasks(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,title TEXT NOT NULL,owner_key TEXT NOT NULL,owner TEXT NOT NULL,start_date TEXT NOT NULL,planned_days INTEGER NOT NULL CHECK(planned_days BETWEEN 1 AND 366),baseline_start TEXT NOT NULL,baseline_days INTEGER NOT NULL,progress REAL NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),completed_date TEXT,plan_changes INTEGER NOT NULL DEFAULT 0,late_plan INTEGER NOT NULL DEFAULT 0,version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL, deleted_at TEXT);

CREATE INDEX attachments_part ON attachments(checklist_item_id);

CREATE INDEX attachments_project_page ON attachments(project_id,created_at DESC,id DESC);

CREATE INDEX `audit_project_time` ON `audit` (`project_id`,`created_at`);

CREATE UNIQUE INDEX backup_project_digest ON import_backups(project_id,digest);

CREATE INDEX catalog_project_machine ON parts_catalog(project_id,machine,material);

CREATE INDEX issues_pending_review ON issues(json_extract(data,'$.approval'),modified_at DESC);

CREATE INDEX issues_project ON issues(project_id);

CREATE INDEX issues_project_modified ON issues(project_id,modified_at DESC);

CREATE INDEX issues_project_part ON issues(project_id,part_id);

CREATE INDEX `notes_project` ON `notes` (`project_id`);

CREATE INDEX notes_project_modified ON notes(project_id,modified_at DESC);

CREATE INDEX `parts_project` ON `parts` (`project_id`);

CREATE INDEX parts_project_machine ON parts(project_id,json_extract(data,'$.machine'));

CREATE INDEX projects_site_period ON projects(COALESCE(site_id,'legacy'),start_date DESC,id DESC) WHERE deleted_at IS NULL;

CREATE INDEX recommendations_project_machine ON part_recommendations(project_id,machine,created_at DESC);

CREATE INDEX session_presence ON sessions(last_seen);

CREATE INDEX sessions_company ON sessions(company_id);

CREATE INDEX sessions_engineer ON sessions(role,name);

CREATE INDEX sessions_expiry ON sessions(expires_at);

CREATE INDEX task_progress_date ON task_progress(task_id,report_date DESC);

CREATE INDEX timeline_notes_project_time ON project_timeline_notes(project_id,at_time,id);

CREATE INDEX work_entries_project_date ON work_entries(project_id,machine,report_date DESC);

CREATE UNIQUE INDEX work_entry_owner_task_date ON work_entries(project_id,machine,owner_key,report_date,COALESCE(task_id,''));

CREATE INDEX work_photos_entry ON work_photos(entry_id);

CREATE INDEX work_tasks_project_machine ON work_tasks(project_id,machine,owner_key);
