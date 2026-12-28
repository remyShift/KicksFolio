CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "brands" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "brands_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brand_id" integer NOT NULL,
	"model" text NOT NULL,
	"description" text,
	"image_path" text,
	"image_url" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_single_image" CHECK (num_nonnulls("products"."image_path", "products"."image_url") <= 1)
);
--> statement-breakpoint
CREATE TABLE "sneaker_details" (
	"product_id" uuid PRIMARY KEY NOT NULL,
	"sku" text,
	"gender" text NOT NULL,
	CONSTRAINT "sneaker_details_sku_unique" UNIQUE("sku"),
	CONSTRAINT "sneaker_details_sku_normalized" CHECK ("sneaker_details"."sku" = upper(trim("sneaker_details"."sku")) and "sneaker_details"."sku" <> ''),
	CONSTRAINT "sneaker_details_gender_known" CHECK ("sneaker_details"."gender" in ('men', 'women'))
);
--> statement-breakpoint
CREATE TABLE "collection_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"condition" integer NOT NULL,
	"status" text NOT NULL,
	"price_paid" numeric(10, 2),
	"estimated_value" numeric(10, 2),
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collection_items_condition_range" CHECK ("collection_items"."condition" between 1 and 10),
	CONSTRAINT "collection_items_status_known" CHECK ("collection_items"."status" in ('rocking', 'selling', 'stocking')),
	CONSTRAINT "collection_items_amounts_positive" CHECK ("collection_items"."price_paid" >= 0 and "collection_items"."estimated_value" >= 0)
);
--> statement-breakpoint
CREATE TABLE "item_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"path" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "item_photos_itemId_position_unique" UNIQUE("item_id","position"),
	CONSTRAINT "item_photos_position_positive" CHECK ("item_photos"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "sneaker_item_details" (
	"item_id" uuid PRIMARY KEY NOT NULL,
	"size_eu" numeric(3, 1) NOT NULL,
	"size_us" numeric(3, 1) NOT NULL,
	"has_original_box" boolean NOT NULL,
	"is_deadstock" boolean NOT NULL,
	CONSTRAINT "sneaker_item_details_size_range" CHECK ("sneaker_item_details"."size_eu" between 35 and 50 and "sneaker_item_details"."size_us" between 3 and 17)
);
--> statement-breakpoint
CREATE TABLE "wishlist_items" (
	"owner_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wishlist_items_owner_id_product_id_pk" PRIMARY KEY("owner_id","product_id")
);
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sneaker_details" ADD CONSTRAINT "sneaker_details_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_photos" ADD CONSTRAINT "item_photos_item_id_collection_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."collection_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sneaker_item_details" ADD CONSTRAINT "sneaker_item_details_item_id_collection_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."collection_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "products_brand_id_index" ON "products" USING btree ("brand_id");--> statement-breakpoint
CREATE INDEX "collection_items_owner_id_index" ON "collection_items" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "collection_items_product_id_index" ON "collection_items" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "wishlist_items_product_id_index" ON "wishlist_items" USING btree ("product_id");