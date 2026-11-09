-- Effective schema after migrations 0000 through 0008. Structure only; no data.

CREATE TABLE `admin_recovery` (
	`code_hash` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`used_at` text,
	`claim` text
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

CREATE TABLE customer_companies(id TEXT PRIMARY KEY,name TEXT NOT NULL,company_key TEXT NOT NULL UNIQUE,password TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,all_projects INTEGER NOT NULL DEFAULT 0,projects TEXT NOT NULL DEFAULT '[]',version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);

CREATE TABLE `engineer_users` (
	`username` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
, `all_machines` integer DEFAULT 1 NOT NULL, `machines` text DEFAULT '[]' NOT NULL, all_projects integer NOT NULL DEFAULT 1, projects text NOT NULL DEFAULT '[]', password text);

CREATE TABLE `file_cleanup` (
	`key` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL
);

CREATE TABLE import_backups (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), name TEXT NOT NULL, machine TEXT NOT NULL, digest TEXT NOT NULL, object_key TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL);

CREATE TABLE `issues` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`part_id` text NOT NULL,
	`data` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`owner` text NOT NULL,
	`modified_at` text NOT NULL,
	`mutation` text NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`part_id`) REFERENCES `parts`(`id`) ON UPDATE no action ON DELETE no action
);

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
, removed_machines TEXT NOT NULL DEFAULT '[]');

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

CREATE INDEX `audit_project_time` ON `audit` (`project_id`,`created_at`);

CREATE UNIQUE INDEX backup_project_digest ON import_backups(project_id,digest);

CREATE INDEX `issues_project` ON `issues` (`project_id`);

CREATE INDEX `notes_project` ON `notes` (`project_id`);

CREATE INDEX `parts_project` ON `parts` (`project_id`);

CREATE INDEX session_presence ON sessions(last_seen);

-- Expression index covers project/machine lookups without reading every part JSON.
CREATE INDEX IF NOT EXISTS parts_project_machine ON parts(project_id,json_extract(data,'$.machine'));
CREATE INDEX IF NOT EXISTS issues_project_modified ON issues(project_id,modified_at DESC);
CREATE INDEX IF NOT EXISTS notes_project_modified ON notes(project_id,modified_at DESC);
CREATE INDEX IF NOT EXISTS issues_pending_review ON issues(json_extract(data,'$.approval'),modified_at DESC);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS sessions_engineer ON sessions(role,name);
CREATE INDEX IF NOT EXISTS sessions_company ON sessions(company_id);
CREATE TABLE IF NOT EXISTS attachments (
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
CREATE INDEX IF NOT EXISTS attachments_project_page ON attachments(project_id,created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS attachments_part ON attachments(checklist_item_id);

CREATE TABLE sites (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 name_key TEXT NOT NULL UNIQUE,
 version INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
INSERT INTO sites(id,name,name_key,created_at,updated_at)
VALUES('legacy','Unassigned projects','unassigned projects',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
-- Nullable REFERENCES allows adding this column to an already populated D1 table.
-- Older Worker versions may insert NULL after rollback; readers treat it as legacy.
ALTER TABLE projects ADD COLUMN site_id TEXT REFERENCES sites(id);
UPDATE projects SET site_id='legacy' WHERE site_id IS NULL;
CREATE INDEX projects_site_period ON projects(COALESCE(site_id,'legacy'),start_date DESC,id DESC) WHERE deleted_at IS NULL;
-- Existing project/machine expression index supports each visit's history lookup.
