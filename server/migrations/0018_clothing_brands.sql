ALTER TABLE "clothing_item_details" ADD COLUMN "brand_id" integer;--> statement-breakpoint
ALTER TABLE "clothing_item_details" ADD COLUMN "unverified_brand" text;--> statement-breakpoint
ALTER TABLE "clothing_item_details" ADD COLUMN "is_unbranded" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "clothing_item_details" ADD CONSTRAINT "clothing_item_details_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clothing_item_details" ADD CONSTRAINT "clothing_item_details_one_brand" CHECK (num_nonnulls("clothing_item_details"."brand_id", "clothing_item_details"."unverified_brand", nullif("clothing_item_details"."is_unbranded", false)) <= 1);