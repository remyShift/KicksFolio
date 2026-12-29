import { eq, like, sql } from 'drizzle-orm';
import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest';

import type { FoundReference } from '@/modules/catalog/domain/reference-search';
import { createHttpSearch } from '@/modules/catalog/infra/http-search';
import {
	itBehavesLikeAReferenceSearch,
	RUNNER_BARCODE,
} from '@/modules/catalog/infra/reference-search.contract';
import { createServer } from '@/platform/server';

import type { Database } from '../../../../database/database';
import { createTestDatabase } from '../../../../database/test-database';
import { startApi } from '../../../../test-api';
import { rateLimits, users } from '../../../account/schema';
import { DAILY_SEARCHES } from '../../domain/search-quota';
import {
	PCKT_KEY,
	RUNNER_IN_PCKT,
	sizeWith,
	startFakePckt,
} from '../../infra/fake-pckt';
import { createPckt } from '../../infra/pckt';
import { products } from '../../infra/schema';

let database: Database;
let pckt: Awaited<ReturnType<typeof startFakePckt>>;
let api: Awaited<ReturnType<typeof startApi>>;
let ada: string;

beforeAll(async () => {
	pckt = await startFakePckt();
	database = await createTestDatabase();
});

afterAll(() => pckt.close());

beforeEach(async () => {
	vi.restoreAllMocks();
	pckt.sneakers = [RUNNER_IN_PCKT];
	pckt.requests = [];
	pckt.replies = [];

	await database.delete(users);
	await database.delete(products);
	const source = createPckt(PCKT_KEY, { url: pckt.url, pause: 1 });
	api = await startApi(database, { source });
	ada = await api.signUp('ada@example.com');
});

const search = (query: string) =>
	api.call(`/v1/references/search?${query}`, { cookie: ada });

const addItem = (reference: FoundReference) =>
	api.call('/v1/items', {
		method: 'POST',
		cookie: ada,
		body: {
			condition: 9,
			status: 'rocking',
			pricePaid: null,
			estimatedValue: reference.estimatedValue,
			photos: [],
			details: {
				size: { EU: 42, US: 8.5 },
				hasOriginalBox: false,
				isDeadstock: false,
				reference,
			},
		},
	});

describe('HTTP search', () => {
	itBehavesLikeAReferenceSearch(async () =>
		createHttpSearch(createServer({ url: api.url, readCookie: () => ada }))
	);
});

describe('the pause of the search', () => {
	const isPaused = async () =>
		(await api.call('/v1/references/search/pause', { cookie: ada })).json();

	it('is told to the app, without asking the source', async () => {
		expect(await isPaused()).toEqual({ isPaused: false });
		expect(pckt.requests).toEqual([]);

		// Without a key, nothing outside the catalogue can be found.
		api = await startApi(database);
		expect(await isPaused()).toEqual({ isPaused: true });
	});
});

describe('the search', () => {
	it('asks the source once, then answers from the catalogue', async () => {
		const first = await (await search('sku=TEST01-001')).json();
		const second = await (await search('sku=%20test01-001')).json();

		expect(first).toMatchObject({ estimatedValue: 120 });
		expect(second).toEqual(first);
		// One search, then the sneaker it found.
		expect(pckt.requests).toHaveLength(2);
	});

	it('asks the source once for a barcode, then for no size of the model', async () => {
		pckt.sneakers = [
			{
				...RUNNER_IN_PCKT,
				variants: [
					sizeWith('123456789012'),
					{
						barcodes: [
							...sizeWith('123456789029').barcodes,
							{ identifier_type: 'UPC' },
						],
					},
					{ barcodes: null },
				],
			},
		];
		const first = await (await search(`barcode=${RUNNER_BARCODE}`)).json();

		for (const barcode of [RUNNER_BARCODE, '0123456789029']) {
			expect(await (await search(`barcode=${barcode}`)).json()).toEqual(
				first
			);
		}
		expect(first).not.toHaveProperty('barcodes');
		expect(pckt.requests).toHaveLength(2);
	});

	it('stops one account that asks the source too often, but not the others', async () => {
		await search('sku=TEST01-001');
		await database
			.update(rateLimits)
			.set({ count: DAILY_SEARCHES.calls })
			.where(like(rateLimits.key, '%new reference'));

		expect((await search('sku=TEST02-002')).status).toBe(429);
		// Already in the catalogue.
		expect((await search('sku=TEST01-001')).status).toBe(200);

		ada = await api.signUp('bob@example.com');
		expect((await search('sku=TEST02-002')).status).toBe(200);
	});

	it('still stops the account after the counters of the sign-in are cleaned', async () => {
		await search('sku=TEST01-001');
		await database
			.update(rateLimits)
			.set({ count: DAILY_SEARCHES.calls })
			.where(like(rateLimits.key, '%new reference'));

		// Two minutes later: the next sign-in deletes the counters that are too old.
		await database
			.update(rateLimits)
			.set({ lastRequest: sql`${rateLimits.lastRequest} - 120000` });
		await database
			.insert(rateLimits)
			.values({ key: 'old', count: 1, lastRequest: 0 });
		await api.signUp('carol@example.com');
		await vi.waitFor(async () =>
			expect(
				await database.$count(rateLimits, eq(rateLimits.key, 'old'))
			).toBe(0)
		);

		expect((await search('sku=TEST02-002')).status).toBe(429);
	});

	it('keeps one reference, however many people look for it', async () => {
		const responses = await Promise.all([
			search('sku=TEST01-001'),
			search('sku=TEST01-001'),
			search(`barcode=${RUNNER_BARCODE}`),
		]);

		expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
		expect(await database.$count(products)).toBe(1);
	});

	it('gives its picture and its SKU to the item added afterwards', async () => {
		const found = await (await search(`barcode=${RUNNER_BARCODE}`)).json();

		const { reference } = (await (await addItem(found)).json()).details;

		expect(reference).toMatchObject({
			sku: 'TEST01-001',
			imageUrl: 'https://images.test/runner.jpg',
		});
	});

	it.each([
		['a long title', { title: 'Nike ' + 'long '.repeat(50) }],
		['a long description', { description: 'long '.repeat(2000) }],
		['a long SKU', { sku: 'A'.repeat(60) }],
		['a unisex model', { gender: 'unisex' }],
	])(
		'gives a reference that an item can be added with: %s',
		async (_, more) => {
			pckt.sneakers = [{ ...RUNNER_IN_PCKT, ...more }];
			const found = await (
				await search(`barcode=${RUNNER_BARCODE}`)
			).json();

			expect((await addItem(found)).status).toBe(201);
		}
	);

	it('reads an answer with almost nothing in it', async () => {
		pckt.sneakers = [
			{
				id: 'xt-6',
				title: 'Salomon XT-6',
				sku: 'L41086600',
				gender: 'unisex',
				image_url: 'javascript:alert(1)',
				avg_price: 'unknown',
			},
		];

		expect(await (await search('sku=L41086600')).json()).toEqual({
			brand: null,
			model: 'Salomon XT-6',
			sku: 'L41086600',
			gender: null,
			description: null,
			imageUrl: null,
			estimatedValue: null,
		});
	});

	it('finds nothing when the source answers 404', async () => {
		pckt.replies = [{ status: 404, body: {} }];

		expect(await (await search('sku=TEST01-001')).json()).toBeNull();
	});

	it.each([
		['no more credits', { status: 426, body: { key: PCKT_KEY } }],
		['another shape', { body: { products: [] } }],
	])('says when it cannot answer, on %s', async (_, reply) => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		pckt.replies = [reply];

		const response = await search('sku=TEST01-001');

		expect(response.status).toBe(503);
		expect(await response.json()).toMatchObject({
			error: { code: 'search_unavailable' },
		});
	});

	it.each([
		'',
		'sku=',
		'barcode=abc',
		`sku=${encodeURIComponent('A OR 1 = 1')}`,
		`sku=TEST01-001&barcode=${RUNNER_BARCODE}`,
	])('refuses "%s"', async (query) => {
		expect((await search(query)).status).toBe(400);
		expect(pckt.requests).toEqual([]);
	});
});
