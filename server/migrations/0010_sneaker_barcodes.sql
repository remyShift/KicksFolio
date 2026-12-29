CREATE TABLE "sneaker_barcodes" (
	"barcode" text PRIMARY KEY NOT NULL,
	"product_id" uuid NOT NULL,
	CONSTRAINT "sneaker_barcodes_normalized" CHECK ("sneaker_barcodes"."barcode" ~ '^[1-9][0-9]{0,13}$')
);
--> statement-breakpoint
ALTER TABLE "sneaker_barcodes" ADD CONSTRAINT "sneaker_barcodes_product_id_sneaker_details_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."sneaker_details"("product_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sneaker_barcodes_product_id_index" ON "sneaker_barcodes" USING btree ("product_id");