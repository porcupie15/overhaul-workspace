CREATE VIEW issue_part_sources AS
 SELECT id,project_id,data,'checklist' AS source_kind FROM parts
 UNION ALL SELECT id,project_id,data,'catalogue' AS source_kind FROM parts_catalog c WHERE NOT EXISTS(SELECT 1 FROM parts p WHERE p.id=c.id);
CREATE TABLE issues_next(id TEXT PRIMARY KEY NOT NULL,project_id TEXT NOT NULL REFERENCES projects(id),part_id TEXT NOT NULL,checklist_part_id TEXT REFERENCES parts(id),catalog_part_id TEXT REFERENCES parts_catalog(id),data TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 1,owner TEXT NOT NULL,modified_at TEXT NOT NULL,mutation TEXT NOT NULL,
 CHECK((checklist_part_id=part_id AND catalog_part_id IS NULL) OR (catalog_part_id=part_id AND checklist_part_id IS NULL)),
 CHECK(checklist_part_id IS NOT NULL OR catalog_part_id IS NOT NULL));
INSERT INTO issues_next(id,project_id,part_id,checklist_part_id,data,version,owner,modified_at,mutation) SELECT id,project_id,part_id,part_id,data,version,owner,modified_at,mutation FROM issues;
DROP TABLE issues;
ALTER TABLE issues_next RENAME TO issues;
CREATE INDEX issues_project ON issues(project_id);
CREATE INDEX issues_project_part ON issues(project_id,part_id);

CREATE INDEX issues_project_modified ON issues(project_id,modified_at DESC);
CREATE INDEX issues_pending_review ON issues(json_extract(data,'$.approval'),modified_at DESC);
