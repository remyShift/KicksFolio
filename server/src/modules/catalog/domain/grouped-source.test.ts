import { setTimeout as sleep } from 'node:timers/promises';

import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { createMemoryReferences } from '../infra/memory-references';
import { createMemoryWaitingSearches } from '../infra/memory-waiting-searches';
import { groupedSource } from './grouped-source';
import {
	searchesUsedUp,
	searchUnavailable,
	type SourcedReference,
	type Wanted,
} from './sneaker-source';

const SOURCED: SourcedReference = { ...RUNNER, barcodes: ['123456789012'] };
const named = (model: string) => ({ ...SOURCED, model });

/** `turns` says who gets the next calls, then everyone does. */
function setUp(turns: boolean[] = [], pause = () => sleep(1)) {
	const find = vi.fn(async (wanted: Wanted[]) =>
		wanted.map((one): SourcedReference | null =>
			named('sku' in one ? one.sku : one.barcode)
		)
	);
	const byName = vi.fn(async (name: string) => [{ ...RUNNER, model: name }]);
	const nextTurns = [...turns];
	const references = createMemoryReferences();
	const background: Promise<unknown>[] = [];
	const source = groupedSource({
		calls: { find, byName },
		waiting: createMemoryWaitingSearches(),
		references,
		inBackground: (work) => void background.push(work),
		takeTurn: async () => nextTurns.shift() ?? true,
		pause,
	});
	const endOfBackground = () => Promise.all(background);

	/** Models of the catalogue at $100, which is too old. */
	async function addOldPrices(count: number) {
		for (let index = 0; index < count; index++) {
			const sku = `OLD-${index}`;
			await references.add({
				...RUNNER,
				brandId: 1,
				sku,
				gender: 'men',
			});
			await references.keepPrice(sku, {
				value: 100,
				askAgainAt: new Date(),
			});
			await references.wantPrice(sku);
		}
	}
	return { find, byName, source, references, addOldPrices, endOfBackground };
}

describe('searches grouped in one call', () => {
	it('gives what the source knows of a SKU', async () => {
		const { source } = setUp();

		expect(await source.bySku('TEST01-001')).toEqual(named('TEST01-001'));
	});

	it('makes a single call for those who search in the same second', async () => {
		const { source, find } = setUp([false, false]);

		expect(
			await Promise.all([
				source.bySku('TEST01-001'),
				source.byBarcode('123456789012'),
			])
		).toEqual([named('TEST01-001'), named('123456789012')]);

		expect(find).toHaveBeenCalledExactlyOnceWith([
			{ sku: 'TEST01-001' },
			{ barcode: '123456789012' },
		]);
	});

	it('makes no call for nobody, when two get a turn together', async () => {
		const { source, find } = setUp();

		await Promise.all([
			source.bySku('TEST01-001'),
			source.bySku('TEST01-002'),
		]);

		expect(find).toHaveBeenCalledOnce();
	});

	it.each([
		['has no more credits', searchesUsedUp()],
		['does not answer', searchUnavailable()],
	])('tells everyone who waits when the source %s', async (_, failure) => {
		const { source, find } = setUp([false, false]);
		find.mockRejectedValue(failure);

		const both = await Promise.allSettled([
			source.bySku('TEST01-001'),
			source.bySku('TEST01-002'),
		]);

		const refused = { status: 'rejected', reason: failure };
		expect(both).toEqual([refused, refused]);
		expect(find).toHaveBeenCalledOnce();
	});

	it('gives up after 10 seconds, when the turn never comes', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		onTestFinished(() => void vi.useRealTimers());
		const { source } = setUp(Array(1000).fill(false));

		const search = source.bySku('TEST01-001');
		vi.setSystemTime(Date.now() + 10_001);

		await expect(search).rejects.toMatchObject({
			reason: 'search_unavailable',
		});
	});

	it('gives everyone in the call an answer that comes after 10 seconds, since it is paid', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		onTestFinished(() => void vi.useRealTimers());
		const { source, find } = setUp([false, false]);
		find.mockImplementation(async (wanted) => {
			vi.setSystemTime(Date.now() + 10_001);
			await sleep(20);
			return wanted.map(() => SOURCED);
		});

		expect(
			await Promise.all([
				source.bySku('TEST01-001'),
				source.bySku('TEST01-002'),
			])
		).toEqual([SOURCED, SOURCED]);
	});

	it('gives up on a call whose server stopped', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		onTestFinished(() => void vi.useRealTimers());
		const { source, find } = setUp([false, true]);
		find.mockImplementation(() => new Promise(() => {}));

		const search = source.bySku('TEST01-001');
		void source.bySku('TEST01-002');
		await vi.waitFor(() => expect(find).toHaveBeenCalled());
		vi.setSystemTime(Date.now() + 22_001);

		await expect(search).rejects.toMatchObject({
			reason: 'search_unavailable',
		});
	});

	it('pays nothing for someone who gave up', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		onTestFinished(() => void vi.useRealTimers());
		const { source, find } = setUp([false]);
		const abandoned = source.bySku('TEST01-001');
		vi.setSystemTime(Date.now() + 10_001);
		await expect(abandoned).rejects.toThrow();

		await source.bySku('TEST01-002');

		expect(find).toHaveBeenCalledExactlyOnceWith([{ sku: 'TEST01-002' }]);
	});

	it('asks for 50 sneakers at most, and for the others in the next second', async () => {
		const { source, find } = setUp(Array(51).fill(false));

		await Promise.all(
			Array.from({ length: 51 }, (_, index) =>
				source.bySku(`TEST${index}`)
			)
		);

		expect(find.mock.calls.map(([wanted]) => wanted.length)).toEqual([
			50, 1,
		]);
		expect(find.mock.calls[1]).toEqual([[{ sku: 'TEST50' }]]);
	});

	it('searches a name in a turn of its own', async () => {
		const pause = vi.fn(() => sleep(1));
		const { source } = setUp([false, false], pause);

		expect(await source.byName('Runner')).toEqual([
			{ ...RUNNER, model: 'Runner' },
		]);

		expect(pause).toHaveBeenCalledTimes(2);
	});

	it('gives up on a name after 4 seconds, since a wish waits to be saved', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		onTestFinished(() => void vi.useRealTimers());
		const { source, byName } = setUp(Array(1000).fill(false));

		const search = source.byName('Runner');
		vi.setSystemTime(Date.now() + 4_001);

		await expect(search).rejects.toMatchObject({
			reason: 'search_unavailable',
		});
		expect(byName).not.toHaveBeenCalled();
	});
});

describe('the old prices', () => {
	it('are asked again in the places that the searches leave free', async () => {
		const context = setUp();
		const { source, find, references } = context;
		await context.addOldPrices(60);

		await source.bySku('TEST01-001');
		await context.endOfBackground();

		const [wanted] = find.mock.calls[0]!;
		expect(wanted).toHaveLength(50);
		expect(wanted.slice(0, 2)).toEqual([
			{ sku: 'TEST01-001' },
			{ sku: 'OLD-0' },
		]);
		expect(await references.priceOf('OLD-0')).toMatchObject({
			value: RUNNER.estimatedValue,
		});
		expect(await references.wantedPrices(50)).toHaveLength(11);
	});

	it('stay the last ones known when the source fails, asked again in an hour', async () => {
		const context = setUp();
		const { source, find, references } = context;
		await context.addOldPrices(1);
		find.mockRejectedValue(searchUnavailable());

		await expect(source.bySku('TEST01-001')).rejects.toThrow();
		await context.endOfBackground();

		const price = await references.priceOf('OLD-0');
		expect(price!.value).toBe(100);
		expect(price!.askAgainAt.getTime()).toBeGreaterThan(
			Date.now() + 59 * 60_000
		);
		expect(await references.wantedPrices(50)).toEqual([]);
	});

	it('wait for a call that someone else needs', async () => {
		const context = setUp();
		const { source, find } = context;
		await context.addOldPrices(1);

		await source.refreshPrice('OLD-0');
		await context.endOfBackground();
		expect(find).not.toHaveBeenCalled();

		await source.bySku('TEST01-001');
		expect(find.mock.calls[0]![0]).toContainEqual({ sku: 'OLD-0' });
	});

	it('get a call of their own once they are enough to fill it', async () => {
		const context = setUp();
		const { source, find, references } = context;
		await context.addOldPrices(49);
		await references.add({
			...RUNNER,
			brandId: 1,
			sku: 'TEST01-001',
			gender: 'men',
		});

		await source.refreshPrice('TEST01-001');
		await context.endOfBackground();

		expect(find).toHaveBeenCalledOnce();
		expect(await references.wantedPrices(50)).toEqual([]);
	});

	it('get a call of their own after a day, when nobody else needs one', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		onTestFinished(() => void vi.useRealTimers());
		const context = setUp();
		const { source, find } = context;
		await context.addOldPrices(1);
		vi.setSystemTime(Date.now() + 25 * 3_600_000);

		await source.refreshPrice('OLD-0');
		await context.endOfBackground();

		expect(find).toHaveBeenCalledExactlyOnceWith([{ sku: 'OLD-0' }]);
	});

	it('let someone else have the turn', async () => {
		const context = setUp([false]);
		const { source, find } = context;
		await context.addOldPrices(50);

		await source.refreshPrice('OLD-0');
		await context.endOfBackground();

		expect(find).not.toHaveBeenCalled();
	});

	it('ask nothing when someone else just got the new price', async () => {
		const context = setUp();

		await context.source.refreshPrice('NOPE-000');

		await expect(context.endOfBackground()).resolves.toBeDefined();
		expect(context.find).not.toHaveBeenCalled();
	});

	it('stay the last ones known when the source lost the model', async () => {
		const context = setUp();
		const { source, find, references } = context;
		await context.addOldPrices(1);
		find.mockResolvedValue([SOURCED, null]);

		await source.bySku('TEST01-001');
		await context.endOfBackground();

		expect(await references.priceOf('OLD-0')).toMatchObject({ value: 100 });
		expect(await references.wantedPrices(50)).toEqual([]);
	});

	it('are asked once, even when someone sees one during the call', async () => {
		const context = setUp();
		const { source, find } = context;
		await context.addOldPrices(50);
		find.mockImplementation(async (wanted) => {
			await sleep(20);
			return wanted.map(() => SOURCED);
		});

		await source.refreshPrice('OLD-0');
		await sleep(5);
		await source.refreshPrice('OLD-1');
		await context.endOfBackground();

		expect(find).toHaveBeenCalledOnce();
	});

	it('make no call when someone else takes them all just before', async () => {
		const context = setUp();
		const { source, find, references } = context;
		await context.addOldPrices(50);
		const wanted = await references.wantedPrices(50);
		await references.takeWantedPrices(50);
		vi.spyOn(references, 'wantedPrices').mockResolvedValue(wanted);

		await source.refreshPrice('NOPE-000');
		await context.endOfBackground();

		expect(find).not.toHaveBeenCalled();
	});
});
