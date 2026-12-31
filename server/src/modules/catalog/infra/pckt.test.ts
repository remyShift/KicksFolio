import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { PCKT_KEY, RUNNER_IN_PCKT, sizeWith, startFakePckt } from './fake-pckt';
import { createPckt } from './pckt';

const SOURCED = { ...RUNNER, barcodes: ['123456789012'] };

let pckt: Awaited<ReturnType<typeof startFakePckt>>;

beforeAll(async () => {
	pckt = await startFakePckt();
});

afterAll(() => pckt.close());

beforeEach(() => {
	vi.restoreAllMocks();
	pckt.sneakers = [RUNNER_IN_PCKT];
	pckt.requests = [];
	pckt.replies = [];
});

const RUNNER_WANTED = [{ sku: 'TEST01-001' }];

const create = (pause = 1) => createPckt(PCKT_KEY, { url: pckt.url, pause });

describe('pckt.sh', () => {
	it('finds SKUs and barcodes in a single call, each at its place', async () => {
		const racer = {
			...RUNNER_IN_PCKT,
			title: 'Nike Test Racer',
			sku: 'TEST01-002',
			variants: [sizeWith('223456789012')],
		};
		pckt.sneakers = [racer, RUNNER_IN_PCKT];

		expect(
			await create().find([
				{ sku: 'TEST01-001' },
				{ barcode: '9999999999999' },
				{ barcode: '223456789012' },
			])
		).toEqual([
			SOURCED,
			null,
			{
				...SOURCED,
				model: 'Test Racer',
				sku: 'TEST01-002',
				barcodes: ['223456789012'],
			},
		]);
		expect(pckt.requests).toHaveLength(1);
	});

	it.each(['123456789012', '0123456789012', '00123456789012'])(
		'finds the barcode %s, with or without the zeros in front',
		async (barcode) => {
			expect(await create().find([{ barcode }])).toEqual([SOURCED]);
		}
	);

	it('finds a barcode of 8 digits', async () => {
		pckt.sneakers = [
			{ ...RUNNER_IN_PCKT, variants: [sizeWith('01234565')] },
		];

		expect(await create().find([{ barcode: '01234565' }])).toEqual([
			{ ...RUNNER, barcodes: ['01234565'] },
		]);
	});

	it('asks again when someone else took the call of this second', async () => {
		pckt.replies = [
			{ status: 429, body: {} },
			{ status: 429, body: {} },
		];

		expect(await create().find(RUNNER_WANTED)).toEqual([SOURCED]);
	});

	it.each([
		['a refused key', { status: 401, body: {} }],
		['another shape', { body: { products: [] } }],
	])('says that it cannot answer, on %s', async (_, reply) => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		pckt.replies = [reply];

		await expect(create().find(RUNNER_WANTED)).rejects.toMatchObject({
			reason: 'search_unavailable',
		});
		expect(JSON.stringify(error.mock.calls.map(String))).not.toContain(
			PCKT_KEY
		);
		// Neither will be fixed by asking again.
		expect(pckt.requests).toHaveLength(1);
	});

	it('says when there are no more credits', async () => {
		pckt.replies = [{ status: 426, body: {} }];

		await expect(create().find(RUNNER_WANTED)).rejects.toMatchObject({
			reason: 'searches_used_up',
		});
	});

	it.each([
		[
			'a thumbnail of StockX, larger',
			'https://images.stockx.com/images/Runner.jpg?fit=fill&w=140&h=100&dpr=2',
			'https://images.stockx.com/images/Runner.jpg?fit=fill&w=700&h=500&dpr=2',
		],
		[
			'any other picture, as it is',
			'https://images.test/runner.jpg?w=140&h=100',
			'https://images.test/runner.jpg?w=140&h=100',
		],
	])('gives %s', async (_, picture, expected) => {
		pckt.sneakers = [{ ...RUNNER_IN_PCKT, image: picture, gallery: [] }];

		expect(await create().find(RUNNER_WANTED)).toMatchObject([
			{ imageUrl: expected },
		]);
	});

	it('gives every result of a name for a single call, in its order', async () => {
		pckt.sneakers = [
			RUNNER_IN_PCKT,
			{
				...RUNNER_IN_PCKT,
				sku: 'TEST01-002',
				title: "Nike Test Runner 1 (Women's)",
				gender: 'women',
			},
		];

		expect(await create().byName('Nike Test Runner 1')).toMatchObject([
			{
				model: 'Test Runner 1',
				sku: 'TEST01-001',
				imageUrl: 'https://images.test/small.jpg',
			},
			{ model: "Test Runner 1 (Women's)", gender: 'women' },
		]);
		expect(pckt.requests).toHaveLength(1);
		expect(await create().byName('Unknown & co')).toEqual([]);
	});
});
