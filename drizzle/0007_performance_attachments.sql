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
