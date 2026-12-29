-- The sneakers of the catalogue, invented. Their price stays fresh, so the server asks nobody for it.
with wanted (model, sku) as (
	values
		('Paper Runner', 'E2E001-100'),
		('Air Max 1 Pata', 'E2E001-101'),
		('Air Max 1 Patta', 'E2E001-102')
),
product as (
	insert into products (brand_id, model, image_path, estimated_value, ask_price_again_at)
	select brands.id, wanted.model, 'catalogue/paper-runner.png', 240, now() + interval '1 day'
	from wanted, brands where brands.name = 'Nike'
	returning id, model
)
insert into sneaker_details (product_id, sku, gender)
select product.id, wanted.sku, 'men' from product join wanted using (model);
