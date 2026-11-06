CREATE TABLE `admin_recovery` (
	`code_hash` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`used_at` text,
	`claim` text
);
--> statement-breakpoint
CREATE TABLE `engineer_users` (
	`username` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
