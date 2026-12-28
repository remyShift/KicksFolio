import { eq, like, sql } from 'drizzle-orm';
import { createServer as createHttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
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
import type { SneakerSource } from '../../domain/sneaker-source';
import { createKicksDb } from '../../infra/kicksdb';
import { products } from '../../infra/schema';

const KEY = 'kicksdb-key';

const RUNNER_IN_KICKSDB = {
	title: 'Nike Test Runner 1',
	brand: 'Nike',
	sku: 'test01-001',
	gender: 'men',
	description: 'Made up',
	image: 'https://images.test/small.jpg',
	gallery: ['https://images.test/runner.jpg'],
	avg_price: 120,
};

/** Answers in place of KicksDB, over the network. */
let answer: (filter: string) => { status?: number; body: unknown };
let filters: string[];
const kicksDbServer = createHttpServer((req, res) => {
	const { searchParams } = new URL(req.url!, 'http://kicksdb');
	const filter = searchParams.get('filters') ?? searchParams.get('query')!;
	filters.push(filter);
	const { status = 200, body } =
		req.headers.authorization === `Bearer ${KEY}`
			? answer(filter)
			: { status: 401, body: {} };
	res.writeHead(status).end(JSON.stringify(body));
});

let database: Database;
let source: SneakerSource;
let api: Awaited<ReturnType<typeof startApi>>;
let ada: string;

beforeAll(async () => {
	await new Promise<void>((resolve) =>
		kicksDbServer.listen(0, '127.0.0.1', resolve)
	);
	database = await createTestDatabase();
});

afterAll(() => kicksDbServer.close());

beforeEach(async () => {
	vi.restoreAllMocks();
	filters = [];
	const known = ['sku = "TEST01-001"', `barcodes IN ["${RUNNER_BARCODE}"]`];
	answer = (filter) => ({
		body: { data: known.includes(filter) ? [RUNNER_IN_KICKSDB] : [] },
	});

	await database.delete(users);
	await database.delete(products);
	const { port } = kicksDbServer.address() as AddressInfo;
	source = createKicksDb(KEY, `http://127.0.0.1:${port}/products`);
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
	it('asks KicksDB once, then answers from the catalogue', async () => {
		const first = await (await search('sku=TEST01-001')).json();
		const second = await (await search('sku=%20test01-001')).json();

		// The catalogue does not keep prices.
		expect(second).toEqual({ ...first, estimatedValue: null });
		expect(filters).toEqual(['sku = "TEST01-001"']);
	});

	it('stops one account that asks KicksDB too often, but not the others', async () => {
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
			answer = () => ({
				body: { data: [{ ...RUNNER_IN_KICKSDB, ...more }] },
			});
			const found = await (
				await search(`barcode=${RUNNER_BARCODE}`)
			).json();

			expect((await addItem(found)).status).toBe(201);
		}
	);

	it('reads an answer with almost nothing in it', async () => {
		answer = () => ({
			body: {
				data: [
					{
						title: 'Salomon XT-6',
						sku: 'L41086600',
						gender: 'unisex',
						image: 'javascript:alert(1)',
						avg_price: 'unknown',
					},
				],
			},
		});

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

	it('finds nothing when KicksDB answers 404', async () => {
		answer = () => ({ status: 404, body: {} });

		expect(await (await search('sku=TEST01-001')).json()).toBeNull();
	});

	it.each([
		['too many calls', { status: 429, body: { key: KEY } }],
		['another shape', { body: { products: [] } }],
	])('says when it cannot answer, on %s', async (_, reply) => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		answer = () => reply;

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
		expect(filters).toEqual([]);
	});
});

describe('the search by name', () => {
	it('gives every result, in the order of KicksDB', async () => {
		answer = (name) => ({
			body: {
				data:
					name === 'Nike Runner & co'
						? [
								RUNNER_IN_KICKSDB,
								{
									...RUNNER_IN_KICKSDB,
									title: 'Nike Runner 2',
								},
							]
						: [],
			},
		});

		expect(await source.byName('Nike Runner & co')).toMatchObject([
			{ model: 'Test Runner 1', sku: 'TEST01-001' },
			{ model: 'Runner 2' },
		]);
		expect(await source.byName('Unknown')).toEqual([]);
	});
});
