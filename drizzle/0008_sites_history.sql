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
