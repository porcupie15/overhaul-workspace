CREATE TABLE import_backups (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), name TEXT NOT NULL, machine TEXT NOT NULL, digest TEXT NOT NULL, object_key TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL);
CREATE UNIQUE INDEX backup_project_digest ON import_backups(project_id,digest);
