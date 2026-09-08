CREATE TABLE `esa_payment_events` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`received_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `esa_payment_orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `esa_payment_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`product` text NOT NULL,
	`email` text NOT NULL,
	`amount` integer NOT NULL,
	`mode` text NOT NULL,
	`session` text,
	`terms_version` text NOT NULL,
	`accepted_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`state` text NOT NULL,
	`request_json` text NOT NULL,
	`checkout_id` text,
	`redirect_url` text,
	`payment_id` text,
	`paid_at` integer,
	`fulfilment` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `esa_payment_orders_checkout_id_unique` ON `esa_payment_orders` (`checkout_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `esa_payment_orders_payment_id_unique` ON `esa_payment_orders` (`payment_id`);--> statement-breakpoint
CREATE INDEX `esa_orders_owner_created` ON `esa_payment_orders` (`owner`,`created_at`);