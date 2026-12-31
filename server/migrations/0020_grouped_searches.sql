CREATE TABLE "waiting_searches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"wanted" jsonb NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_taken" boolean DEFAULT false NOT NULL,
	"answer" jsonb
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "price_wanted_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "waiting_searches_added_at_index" ON "waiting_searches" USING btree ("added_at");--> statement-breakpoint
CREATE INDEX "products_price_wanted_at_index" ON "products" USING btree ("price_wanted_at") WHERE "products"."price_wanted_at" is not null;