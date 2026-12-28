ALTER TABLE "platform_payment_orders" ADD COLUMN "paypal_order_id" text UNIQUE;
--> statement-breakpoint
ALTER TABLE "platform_payment_orders" ADD COLUMN "paypal_capture_id" text UNIQUE;
--> statement-breakpoint
ALTER TABLE "platform_payment_orders" ADD COLUMN "payment_provider" text DEFAULT 'stripe' NOT NULL;
