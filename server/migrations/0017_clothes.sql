CREATE TABLE "clothing_item_details" (
	"item_id" uuid PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"color" text NOT NULL,
	"name" text,
	"size" text,
	"has_tags" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "collection_items" ALTER COLUMN "product_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "collection_items" ALTER COLUMN "condition" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "collection_items" ALTER COLUMN "status" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "clothing_item_details" ADD CONSTRAINT "clothing_item_details_item_id_collection_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."collection_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_sneaker_complete" CHECK ("collection_items"."product_id" is null or ("collection_items"."condition" is not null and "collection_items"."status" is not null));