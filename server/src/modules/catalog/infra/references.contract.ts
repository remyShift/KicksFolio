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

const DESCRIBED = {
	brandId: 2,
	model: 'Gazelle',
	gender: 'men',
	description: null,
} as const;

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

	it('gives the models of a brand and a gender, the oldest first', async () => {
		const references = await create();
		const describe = (
			model: string,
			brandId = 2,
			gender = 'men' as const
		) =>
			references.describe(
				{ brandId, model, gender, description: null },
				null
			);
		const first = await describe('Zebra');
		const second = await describe('Alpha');
		await describe('Of Nike', 1);
		await references.add(SAMBA);

		expect(await references.claimModels(2, 'men')).toEqual([
			{ id: first, model: 'Zebra' },
			{ id: second, model: 'Alpha' },
		]);
	});

	it('refuses to describe the model of an unknown brand', async () => {
		const references = await create();

		await expect(
			references.describe({ ...DESCRIBED, brandId: 99 }, null)
		).rejects.toMatchObject({ reason: 'invalid' });
	});

	it('gives a reference to complete to one caller only', async () => {
		const references = await create();
		const id = await references.describe(DESCRIBED, null);

		const claims = await Promise.all([
			references.claimPictureSearch(id),
			references.claimPictureSearch(id),
		]);

		expect(claims.filter(Boolean)).toEqual([
			{
				id,
				brand: { id: 2, name: 'Adidas' },
				model: 'Gazelle',
				sku: null,
				gender: 'men',
				description: null,
				imageUrl: null,
			},
		]);
		expect(await references.claimPictureSearch(id)).toBeNull();

		await references.releasePictureSearch(id);
		expect(await references.claimPictureSearch(id)).toMatchObject({ id });
	});

	it('fills what a reference misses', async () => {
		const references = await create();
		const id = await references.describe(DESCRIBED, null);

		await references.complete(id, {
			imageUrl: 'https://images.test/gazelle.jpg',
			description: 'Green',
			sku: 'BB5476',
		});

		expect(await references.bySku('BB5476')).toMatchObject({
			id,
			model: 'Gazelle',
			description: 'Green',
			imageUrl: 'https://images.test/gazelle.jpg',
		});
		expect(await references.claimPictureSearch(id)).toBeNull();
	});
}
