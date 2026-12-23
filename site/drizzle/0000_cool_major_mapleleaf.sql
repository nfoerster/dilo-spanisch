CREATE TABLE `progress` (
	`owner` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`change_id` text NOT NULL,
	`saved` integer NOT NULL,
	`snapshot` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tutor` (
	`slot` integer PRIMARY KEY NOT NULL,
	`owner` text,
	`session` text NOT NULL,
	`pub` text NOT NULL,
	`seen` integer NOT NULL,
	`job` text,
	`stage` text,
	`expires` integer,
	`envelope` text
);
