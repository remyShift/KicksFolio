ALTER TABLE "products" ADD COLUMN "estimated_value" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "ask_price_again_at" timestamp with time zone;