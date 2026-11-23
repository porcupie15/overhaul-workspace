-- Legacy projects retain their explicit existing closeout policy until a lead enables guided workflow.
ALTER TABLE projects ADD COLUMN workflow_enabled INTEGER NOT NULL DEFAULT 0 CHECK (workflow_enabled IN (0,1));
CREATE TABLE onsite_part_flow (
 project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 part_id TEXT NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
 data TEXT NOT NULL, mutation TEXT NOT NULL,
 PRIMARY KEY(project_id,part_id)
);
