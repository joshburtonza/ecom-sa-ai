CREATE TABLE `esa_payment_configuration` (
	`mode` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`attempt` text NOT NULL,
	`encrypted_secret` text,
	`webhook_id` text,
	`created_at` integer NOT NULL
);
