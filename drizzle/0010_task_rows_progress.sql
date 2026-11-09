ALTER TABLE work_tasks ADD COLUMN deleted_at TEXT;
ALTER TABLE part_recommendations ADD COLUMN task_id TEXT REFERENCES work_tasks(id);
CREATE TABLE work_entries_next(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,task_id TEXT REFERENCES work_tasks(id),owner_key TEXT NOT NULL,owner TEXT NOT NULL,report_date TEXT NOT NULL,internal_comment TEXT NOT NULL DEFAULT '',external_comment TEXT NOT NULL DEFAULT '',version INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
INSERT INTO work_entries_next(id,project_id,machine,owner_key,owner,report_date,internal_comment,external_comment,version,created_at,updated_at) SELECT id,project_id,machine,owner_key,owner,report_date,internal_comment,external_comment,version,created_at,updated_at FROM work_entries;
CREATE TABLE work_photos_next(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),entry_id TEXT NOT NULL REFERENCES work_entries_next(id),object_key TEXT NOT NULL UNIQUE,content_type TEXT NOT NULL,customer_visible INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL);
INSERT INTO work_photos_next SELECT * FROM work_photos;
DROP TABLE work_photos;
DROP TABLE work_entries;
ALTER TABLE work_entries_next RENAME TO work_entries;
ALTER TABLE work_photos_next RENAME TO work_photos;
CREATE UNIQUE INDEX work_entry_owner_task_date ON work_entries(project_id,machine,owner_key,report_date,COALESCE(task_id,''));
CREATE INDEX work_entries_project_date ON work_entries(project_id,machine,report_date DESC);
CREATE INDEX work_photos_entry ON work_photos(entry_id);
CREATE TABLE work_score_history(project_id TEXT NOT NULL REFERENCES projects(id),machine TEXT NOT NULL,report_date TEXT NOT NULL,percentage REAL NOT NULL CHECK(percentage BETWEEN 0 AND 100),PRIMARY KEY(project_id,machine,report_date));
-- Preserve every existing daily achievement, including projects with earlier downward corrections.
INSERT INTO work_score_history(project_id,machine,report_date,percentage)
SELECT dates.project_id,dates.machine,dates.report_date,COALESCE(SUM(t.planned_days*COALESCE((SELECT MAX(pr.progress) FROM task_progress pr WHERE pr.task_id=t.id AND pr.report_date<=dates.report_date),0))/SUM(t.planned_days),0)
FROM (SELECT DISTINCT task_progress.project_id,machine,report_date FROM task_progress JOIN work_tasks ON work_tasks.id=task_progress.task_id) dates
JOIN work_tasks t ON t.project_id=dates.project_id AND t.machine=dates.machine GROUP BY dates.project_id,dates.machine,dates.report_date;

INSERT INTO work_score_history(project_id,machine,report_date,percentage)
SELECT dates.project_id,'',dates.report_date,COALESCE(SUM(t.planned_days*COALESCE((SELECT MAX(pr.progress) FROM task_progress pr WHERE pr.task_id=t.id AND pr.report_date<=dates.report_date),0))/SUM(t.planned_days),0)
FROM (SELECT DISTINCT project_id,report_date FROM task_progress) dates JOIN work_tasks t ON t.project_id=dates.project_id GROUP BY dates.project_id,dates.report_date;
