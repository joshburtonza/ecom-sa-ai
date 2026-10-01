CREATE TABLE `esa_sales_leads` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`stage` text NOT NULL,
	`budget` text NOT NULL,
	`notes` text NOT NULL,
	`marketing_consent` integer NOT NULL,
	`consent_version` text NOT NULL,
	`event_at` text,
	`attribution` text NOT NULL,
	`ip_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`status` text DEFAULT 'new' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `esa_leads_ip_created` ON `esa_sales_leads` (`ip_hash`,`created_at`);