import {
	type NewReference,
	OTHER_BRAND_ID,
	type References,
} from '../domain/references';

const SAMBA: NewReference = {
	brandId: 2,
	model: 'Samba OG',
	sku: 'B75806',
	gender: 'women',
	description: 'White',
	imageUrl: 'https://images.test/samba.jpg',
};

/** What every `References` does. `create` starts from an empty catalogue. */
export function itBehavesLikeReferences(create: () => Promise<References>) {
	it('finds a reference by its SKU', async () => {
		const references = await create();
		await references.add(SAMBA);

		expect(await references.bySku('B75806')).toEqual({
			id: expect.any(String),
			brand: { id: 2, name: 'Adidas' },
			model: 'Samba OG',
			sku: 'B75806',
			gender: 'women',
			description: 'White',
			imageUrl: 'https://images.test/samba.jpg',
		});
		expect(await references.bySku('NOPE-000')).toBeNull();
	});

	it('names the brand of what has no known one', async () => {
		const references = await create();
		await references.add({ ...SAMBA, brandId: OTHER_BRAND_ID });

		expect(await references.bySku('B75806')).toMatchObject({
			brand: { id: OTHER_BRAND_ID, name: 'Other' },
		});
	});

	it('keeps the first reference of a SKU', async () => {
		const references = await create();
		await references.add(SAMBA);
		await Promise.all([
			references.add({ ...SAMBA, model: 'Another' }),
			references.add({ ...SAMBA, model: 'A third' }),
		]);

		expect(await references.bySku('B75806')).toMatchObject({
			model: 'Samba OG',
		});
	});
}
