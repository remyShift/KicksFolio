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
			references.describe({ ...DESCRIBED, brandId: 0 }, null)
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

	it('finds a reference by any of its barcodes, whatever the zeros in front', async () => {
		const references = await create();
		await references.add(SAMBA);

		await references.keepBarcodes('B75806', [
			'0123456789012',
			'4066746641234',
		]);

		for (const barcode of ['123456789012', '00123456789012']) {
			expect(await references.byBarcode(barcode)).toMatchObject({
				sku: 'B75806',
			});
		}
		expect(await references.byBarcode('4066746641234')).toMatchObject({
			sku: 'B75806',
		});
		expect(await references.byBarcode('9999999999999')).toBeNull();
	});

	it('keeps the first reference of a barcode, and what is a barcode only', async () => {
		const references = await create();
		await references.add(SAMBA);
		await references.add({ ...SAMBA, sku: 'B75807' });
		await references.keepBarcodes('B75806', ['123456789012']);

		await references.keepBarcodes('B75807', [
			'0123456789012',
			'4066746641234',
			'4066746641234',
			'00000000',
			'unknown',
			'',
		]);

		expect(await references.byBarcode('123456789012')).toMatchObject({
			sku: 'B75806',
		});
		expect(await references.byBarcode('4066746641234')).toMatchObject({
			sku: 'B75807',
		});
		expect(await references.byBarcode('00000000')).toBeNull();
	});

	it('keeps no barcode of a SKU that is not there', async () => {
		const references = await create();

		await references.keepBarcodes('NOPE-000', ['123456789012']);
		await references.add(SAMBA);
		await references.keepBarcodes('B75806', []);

		expect(await references.byBarcode('123456789012')).toBeNull();
	});

	it('keeps the last price of a model, and when to ask it again', async () => {
		const references = await create();
		const [inJune, inJuly] = [
			new Date('2026-06-01'),
			new Date('2026-07-01'),
		];
		await references.add(SAMBA);
		expect(await references.priceOf('B75806')).toBeNull();

		await references.keepPrice('B75806', {
			value: 119.99,
			askAgainAt: inJune,
		});
		expect(await references.priceOf('B75806')).toEqual({
			value: 119.99,
			askAgainAt: inJune,
		});

		// The source knew none this time.
		await references.keepPrice('B75806', {
			value: null,
			askAgainAt: inJuly,
		});
		expect(await references.priceOf('B75806')).toEqual({
			value: 119.99,
			askAgainAt: inJuly,
		});

		await references.keepPrice('NOPE-000', {
			value: 10,
			askAgainAt: inJune,
		});
		expect(await references.priceOf('NOPE-000')).toBeNull();
	});

	it('lists the prices to ask again, wanted for the longest first', async () => {
		const references = await create();
		for (const sku of ['B75806', 'B75807', 'B75808']) {
			await references.add({ ...SAMBA, sku });
		}

		for (const sku of ['B75807', 'B75806', 'B75807']) {
			await references.wantPrice(sku);
		}

		expect(await references.wantedPrices(50)).toEqual([
			{ sku: 'B75807', since: expect.any(Date) },
			{ sku: 'B75806', since: expect.any(Date) },
		]);
		expect(await references.wantedPrices(1)).toHaveLength(1);
	});

	it('wants a price no more once it is asked again, even without a value', async () => {
		const references = await create();
		await references.add(SAMBA);
		await references.wantPrice('B75806');

		await references.keepPrice('B75806', {
			value: null,
			askAgainAt: new Date('2026-07-01'),
		});

		expect(await references.wantedPrices(50)).toEqual([]);
	});

	it('takes the wanted prices once, the oldest first, until someone wants them again', async () => {
		const references = await create();
		for (const sku of ['B75806', 'B75807', 'B75808']) {
			await references.add({ ...SAMBA, sku });
			await references.wantPrice(sku);
		}

		const taken = [
			await references.takeWantedPrices(2),
			await references.takeWantedPrices(2),
			await references.takeWantedPrices(2),
		];
		await references.wantPrice('B75806');

		expect(taken).toEqual([['B75806', 'B75807'], ['B75808'], []]);
		expect(await references.takeWantedPrices(2)).toEqual(['B75806']);
	});
}
