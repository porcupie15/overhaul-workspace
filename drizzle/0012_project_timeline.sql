ALTER TABLE work_photos ADD COLUMN deleted_at TEXT;
CREATE TABLE project_timeline_notes(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),at_time TEXT NOT NULL,comment TEXT NOT NULL,customer_visible INTEGER NOT NULL DEFAULT 1,version INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL,updated_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE INDEX timeline_notes_project_time ON project_timeline_notes(project_id,at_time,id);
