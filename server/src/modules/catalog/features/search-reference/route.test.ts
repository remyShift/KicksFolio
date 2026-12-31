import { like } from 'drizzle-orm';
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

import { callCounts } from '../../../../database/call-counts';
import { createCountWithin } from '../../../../database/count-within';
import type { Database } from '../../../../database/database';
import { createTestDatabase } from '../../../../database/test-database';
import { createTestFiles, startApi } from '../../../../test-api';
import { users } from '../../../account/infra/schema';
import { DAILY_SEARCHES } from '../../domain/search-quota';
import { createDrizzleReferences } from '../../infra/drizzle-references';
import {
	PCKT_KEY,
	RUNNER_IN_PCKT,
	sizeWith,
	startFakePckt,
} from '../../infra/fake-pckt';
import { createPckt } from '../../infra/pckt';
import { products } from '../../infra/schema';
import { createSharedSource, TURN } from '../../infra/shared-source';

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
	const source = createSharedSource(
		createPckt(PCKT_KEY, { url: pckt.url, pause: 1 }),
		{
			database,
			references: createDrizzleReferences({
				database,
				files: createTestFiles(),
			}),
			countWithin: createCountWithin(database),
			waitUntil: () => {},
			secondsBetweenCalls: 0.05,
		}
	);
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

describe('the search', () => {
	it('asks the source once, then answers from the catalogue', async () => {
		const first = await (await search('sku=TEST01-001')).json();
		const second = await (await search('sku=%20test01-001')).json();

		expect(first).toMatchObject({ estimatedValue: 120 });
		expect(second).toEqual(first);
		expect(pckt.requests).toHaveLength(1);
	});

	it('asks the source once for a barcode, then for no size of the model', async () => {
		pckt.sneakers = [
			{
				...RUNNER_IN_PCKT,
				variants: [
					sizeWith('123456789012'),
					{
						identifiers: [
							...sizeWith('123456789029').identifiers,
							{ identifier_type: 'UPC' },
						],
					},
					{ identifiers: null },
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
		expect(pckt.requests).toHaveLength(1);
	});

	it('stops one account that asks the source too often, but not the others', async () => {
		await search('sku=TEST01-001');
		await database
			.update(callCounts)
			.set({ count: DAILY_SEARCHES.calls })
			.where(like(callCounts.key, '%new reference'));

		expect((await search('sku=TEST02-002')).status).toBe(429);
		// Already in the catalogue.
		expect((await search('sku=TEST01-001')).status).toBe(200);

		ada = await api.signUp('bob@example.com');
		expect((await search('sku=TEST02-002')).status).toBe(200);
	});

	it('answers ten people at once in two calls at most', async () => {
		pckt.sneakers = Array.from({ length: 10 }, (_, index) => ({
			...RUNNER_IN_PCKT,
			sku: `TEST01-00${index}`,
			variants: [sizeWith(`12345678901${index}`)],
		}));
		// The time for everyone to arrive, even on a slow computer.
		await createCountWithin(database)(TURN, { calls: 1, seconds: 1 });

		const responses = await Promise.all(
			pckt.sneakers.map(({ sku }) => search(`sku=${sku}`))
		);
		const found = await Promise.all(
			responses.map((response) => response.json())
		);

		expect(found.map(({ sku }) => sku)).toEqual(
			pckt.sneakers.map(({ sku }) => sku)
		);
		expect(pckt.requests.length).toBeLessThanOrEqual(2);
	});

	it('gives an old price at once, and refreshes it in the call of someone else', async () => {
		await search('sku=TEST01-001');
		await database.update(products).set({ askPriceAgainAt: new Date() });
		pckt.sneakers = [
			{ ...RUNNER_IN_PCKT, avg_price: 150 },
			{ ...RUNNER_IN_PCKT, sku: 'TEST01-002' },
		];
		const priceOfRunner = async () =>
			(await (await search('sku=TEST01-001')).json()).estimatedValue;

		expect(await priceOfRunner()).toBe(120);
		await search('sku=TEST01-002');

		await vi.waitFor(async () => expect(await priceOfRunner()).toBe(150));
		expect(pckt.requests).toHaveLength(2);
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
		['a long title', { title: `Nike ${'long '.repeat(50)}` }],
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
				title: 'Salomon XT-6',
				sku: 'L41086600',
				gender: 'unisex',
				image: 'javascript:alert(1)',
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

	it.each([
		['no more credits', { status: 426, body: { key: PCKT_KEY } }],
		['another shape', { body: { products: [] } }],
		['a route that is gone', { status: 404, body: {} }],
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
