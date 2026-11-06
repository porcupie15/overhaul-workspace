ALTER TABLE engineer_users ADD all_projects integer NOT NULL DEFAULT 1;
ALTER TABLE engineer_users ADD projects text NOT NULL DEFAULT '[]';
ALTER TABLE engineer_users ADD password text;
