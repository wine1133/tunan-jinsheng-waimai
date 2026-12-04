CREATE TABLE `address_book` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`consignee` text NOT NULL,
	`phone` text NOT NULL,
	`sex` text DEFAULT '1' NOT NULL,
	`province` text DEFAULT '' NOT NULL,
	`city` text DEFAULT '' NOT NULL,
	`district` text DEFAULT '' NOT NULL,
	`detail` text NOT NULL,
	`label` text DEFAULT '家' NOT NULL,
	`is_default` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shopping_cart` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`dish_id` integer,
	`setmeal_id` integer,
	`name` text NOT NULL,
	`image` text DEFAULT '' NOT NULL,
	`number` integer DEFAULT 1 NOT NULL,
	`amount` integer NOT NULL,
	`create_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` integer DEFAULT 1 NOT NULL,
	`name` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`status` integer DEFAULT 1 NOT NULL,
	`create_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`update_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`create_user` integer DEFAULT 1 NOT NULL,
	`update_user` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_name_uq` ON `categories` (`name`);--> statement-breakpoint
CREATE TABLE `dish_flavors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dish_id` integer NOT NULL,
	`name` text NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dishes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`category_id` integer NOT NULL,
	`price` integer NOT NULL,
	`image` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` integer DEFAULT 1 NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`sales` integer DEFAULT 0 NOT NULL,
	`tag` text DEFAULT '' NOT NULL,
	`create_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`update_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`create_user` integer DEFAULT 1 NOT NULL,
	`update_user` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `employees` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`username` text NOT NULL,
	`password` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`sex` text DEFAULT '1' NOT NULL,
	`id_number` text DEFAULT '' NOT NULL,
	`status` integer DEFAULT 1 NOT NULL,
	`create_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`update_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`create_user` integer DEFAULT 1 NOT NULL,
	`update_user` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `employees_username_uq` ON `employees` (`username`);--> statement-breakpoint
CREATE TABLE `order_detail` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` integer NOT NULL,
	`name` text NOT NULL,
	`image` text DEFAULT '' NOT NULL,
	`dish_id` integer,
	`setmeal_id` integer,
	`number` integer NOT NULL,
	`amount` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`number` text NOT NULL,
	`status` integer DEFAULT 1 NOT NULL,
	`user_id` integer,
	`address_book_id` integer,
	`order_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`checkout_time` text,
	`pay_method` integer DEFAULT 1 NOT NULL,
	`pay_status` integer DEFAULT 0 NOT NULL,
	`amount` integer NOT NULL,
	`remark` text DEFAULT '' NOT NULL,
	`phone` text NOT NULL,
	`address` text NOT NULL,
	`consignee` text NOT NULL,
	`estimated_delivery_time` text,
	`delivery_status` integer DEFAULT 1 NOT NULL,
	`cancel_reason` text,
	`rejection_reason` text
);
--> statement-breakpoint
CREATE TABLE `setmeal_dishes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`setmeal_id` integer NOT NULL,
	`dish_id` integer NOT NULL,
	`copies` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `setmeals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`category_id` integer NOT NULL,
	`name` text NOT NULL,
	`price` integer NOT NULL,
	`image` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` integer DEFAULT 1 NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`sales` integer DEFAULT 0 NOT NULL,
	`create_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`update_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`create_user` integer DEFAULT 1 NOT NULL,
	`update_user` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`openid` text DEFAULT '' NOT NULL,
	`name` text DEFAULT '兔南食客' NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`avatar` text DEFAULT '' NOT NULL,
	`create_time` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
