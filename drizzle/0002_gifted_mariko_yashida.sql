CREATE TABLE `file_cleanup` (
	`key` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `engineer_users` ADD `all_machines` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `engineer_users` ADD `machines` text DEFAULT '[]' NOT NULL;