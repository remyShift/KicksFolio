import { randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { FoundReference } from '@/modules/catalog/domain/reference-search';
import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { callCounts } from '../../../../database/call-counts';
import type { Database } from '../../../../database/database';
import { createTestDatabase } from '../../../../database/test-database';
import { startApi } from '../../../../test-api';
import { users } from '../../../account/infra/schema';
import { DAILY_SEARCHES } from '../../domain/search-quota';
import type { SneakerSource } from '../../domain/sneaker-source';
import { products, sneakerDetails } from '../../infra/schema';

const PICTURE = RUNNER.imageUrl;
const NIKE = 1;

const source = {
	bySku: vi.fn<SneakerSource['bySku']>(),
	byBarcode: vi.fn<SneakerSource['byBarcode']>(),
	refreshPrice: vi.fn(async () => {}),
	byName: vi.fn<SneakerSource['byName']>(),
};

let database: Database;
let api: Awaited<ReturnType<typeof startApi>>;
let ada: string;

beforeAll(async () => {
	database = await createTestDatabase();
});

beforeEach(async () => {
	await database.delete(users);
	await database.delete(products);
	source.bySku.mockReset().mockResolvedValue(null);
	source.byName.mockReset().mockResolvedValue([]);
	api = await startApi(database, { source });
	ada = await api.signUp('ada@example.com');
});

type Sneaker = Partial<
	Pick<FoundReference, 'model' | 'sku' | 'description' | 'imageUrl'>
> & { brandId?: number; gender?: 'men' | 'women' };

/** A reference as someone describes it by hand. */
async function given({
	brandId = NIKE,
	model = RUNNER.model,
	description,
	imageUrl,
	sku,
	gender = 'men',
}: Sneaker = {}) {
	const id = randomUUID();
	await database
		.insert(products)
		.values({ id, brandId, model, description, imageUrl });
	await database
		.insert(sneakerDetails)
		.values({ productId: id, sku, gender });
	return id;
}

const wish = async (id: string, cookie = ada) =>
	(await api.call(`/v1/wishes/${id}`, { method: 'PUT', cookie })).status;

/** The reference as the wishlist then shows it. */
async function wished(id: string) {
	expect(await wish(id)).toBe(204);
	const wishes: { reference: { id: string } }[] = await (
		await api.call('/v1/wishes', { cookie: ada })
	).json();
	return wishes.find(({ reference }) => reference.id === id)?.reference;
}

describe('wishing a reference without a picture', () => {
	it('finds its picture, its SKU and its description by its name', async () => {
		source.byName.mockResolvedValue([
			{ ...RUNNER, model: 'Test Runner 1 Low', sku: 'OTHER-001' },
			{ ...RUNNER, description: null },
		]);
		source.bySku.mockResolvedValue({ ...RUNNER, barcodes: [] });
		const id = await given({ model: 'test  runner 1' });

		expect(await wished(id)).toMatchObject({
			model: 'test  runner 1',
			imageUrl: PICTURE,
			sku: RUNNER.sku,
			description: RUNNER.description,
		});
		expect(source.byName).toHaveBeenCalledWith('Nike test  runner 1');
	});

	it('uses its SKU when it has one', async () => {
		source.bySku.mockResolvedValue({ ...RUNNER, barcodes: [] });
		const id = await given({ model: 'Runner', sku: 'TEST01-001' });

		expect(await wished(id)).toMatchObject({ imageUrl: PICTURE });
		expect(source.bySku).toHaveBeenCalledWith('TEST01-001');
		expect(source.byName).not.toHaveBeenCalled();
	});

	it.each([
		RUNNER.model,
		`${RUNNER.model} (Women's)`,
		`${RUNNER.model} (Women’s)`,
	])('knows the model for women when it is called "%s"', async (model) => {
		source.byName.mockResolvedValue([
			RUNNER,
			{
				...RUNNER,
				model: `${RUNNER.model} (Women's)`,
				gender: 'women',
			},
		]);

		expect(
			await wished(await given({ model, gender: 'women' }))
		).toMatchObject({
			imageUrl: PICTURE,
		});
	});

	it.each<[string, FoundReference[]]>([
		['nothing', []],
		['another model', [{ ...RUNNER, model: 'Test Runner 1 Low' }]],
		[
			'the model for children',
			[{ ...RUNNER, model: `${RUNNER.model} (GS)`, gender: null }],
		],
		['another brand', [{ ...RUNNER, brand: { id: 2, name: 'Adidas' } }]],
		['the model for women', [{ ...RUNNER, gender: 'women' }]],
		['two of the same name', [RUNNER, { ...RUNNER, sku: 'TEST01-002' }]],
	])('leaves it as it is when the source gives %s', async (_, results) => {
		source.byName.mockResolvedValue(results);

		expect(await wished(await given())).toMatchObject({
			imageUrl: null,
			sku: null,
			description: null,
		});
	});

	it('keeps the description of its owner', async () => {
		source.byName.mockResolvedValue([RUNNER]);

		expect(
			await wished(await given({ description: 'Mine' }))
		).toMatchObject({ imageUrl: PICTURE, description: 'Mine' });
	});

	it('takes the picture but not the SKU of another reference', async () => {
		source.byName.mockResolvedValue([RUNNER]);
		await given({ model: 'Runner', sku: RUNNER.sku, imageUrl: PICTURE });

		expect(await wished(await given())).toMatchObject({
			imageUrl: PICTURE,
			sku: null,
		});
	});

	it('asks once, however many people wish it', async () => {
		const bob = await api.signUp('bob@example.com');
		const id = await given();

		await Promise.all([wish(id), wish(id, bob)]);
		await wish(id);

		expect(source.byName).toHaveBeenCalledTimes(1);
	});

	it('is still wished when the source fails, and asks again the next time', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		source.byName.mockRejectedValueOnce(new Error('down'));
		source.byName.mockResolvedValue([RUNNER]);
		const id = await given();

		expect(await wished(id)).toMatchObject({ imageUrl: null });
		expect(error).toHaveBeenCalled();
		expect(await wished(id)).toMatchObject({ imageUrl: PICTURE });
	});

	it('does not ask for an account that searched too much today', async () => {
		await wish(await given());
		await database.update(callCounts).set({ count: DAILY_SEARCHES.calls });
		source.byName.mockClear();

		expect(await wish(await given({ model: 'Runner 2' }))).toBe(204);

		expect(source.byName).not.toHaveBeenCalled();
	});
});

it('does not ask for a reference that has a picture', async () => {
	await wish(await given({ imageUrl: PICTURE }));

	expect(source.byName).not.toHaveBeenCalled();
});
