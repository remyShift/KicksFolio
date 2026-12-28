ALTER TABLE "item_photos" ALTER COLUMN "item_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "item_photos" ALTER COLUMN "position" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "item_photos" ADD COLUMN "owner_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "item_photos" ADD COLUMN "received_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "item_photos" ADD CONSTRAINT "item_photos_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "item_photos_owner_id_index" ON "item_photos" USING btree ("owner_id");--> statement-breakpoint
ALTER TABLE "item_photos" ADD CONSTRAINT "item_photos_position_with_item" CHECK (("item_photos"."item_id" is null) = ("item_photos"."position" is null));