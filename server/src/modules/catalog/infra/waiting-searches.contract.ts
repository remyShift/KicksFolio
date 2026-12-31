import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import type { WaitingSearches } from '../domain/waiting-searches';

/** What every `WaitingSearches` does. */
export function itBehavesLikeWaitingSearches(
	create: () => Promise<WaitingSearches>
) {
	it('gives those that wait, the oldest first', async () => {
		const searches = await create();
		const bySku = await searches.add({ sku: 'TEST01-001' });
		const byBarcode = await searches.add({ barcode: '123456789012' });

		expect(await searches.take(50)).toEqual([
			{ id: bySku, wanted: { sku: 'TEST01-001' } },
			{ id: byBarcode, wanted: { barcode: '123456789012' } },
		]);
	});

	it('gives no more than asked, and never the same twice', async () => {
		const searches = await create();
		for (const sku of ['TEST01-001', 'TEST01-002', 'TEST01-003']) {
			await searches.add({ sku });
		}

		const taken = [await searches.take(2), await searches.take(2)];

		expect(taken.map((some) => some.map(({ wanted }) => wanted))).toEqual([
			[{ sku: 'TEST01-001' }, { sku: 'TEST01-002' }],
			[{ sku: 'TEST01-003' }],
		]);
	});

	it('gives each to one server only, when several take at once', async () => {
		const searches = await create();
		for (let index = 0; index < 20; index++) {
			await searches.add({ sku: `TEST01-${index}` });
		}

		const taken = await Promise.all(
			Array.from({ length: 4 }, () => searches.take(20))
		);

		expect(taken.flat()).toHaveLength(20);
	});

	it('says where a search stands, until its answer', async () => {
		const searches = await create();
		const id = await searches.add({ sku: 'TEST01-001' });
		const states = [await searches.stateOf(id)];

		await searches.take(50);
		states.push(await searches.stateOf(id));
		await searches.answer([{ id, answer: { found: null } }]);
		states.push(await searches.stateOf(id));

		expect(states).toEqual(['waiting', 'asked', { found: null }]);
	});

	it('answers each search with its own answer', async () => {
		const searches = await create();
		const found = await searches.add({ sku: RUNNER.sku! });
		const failed = await searches.add({ sku: 'TEST01-002' });

		await searches.answer([
			{ id: found, answer: { found: { ...RUNNER, barcodes: ['123'] } } },
			{ id: failed, answer: { failure: 'searches_used_up' } },
		]);

		expect([
			await searches.stateOf(found),
			await searches.stateOf(failed),
		]).toEqual([
			{ found: { ...RUNNER, barcodes: ['123'] } },
			{ failure: 'searches_used_up' },
		]);
	});

	it('forgets a removed search, even when its answer comes later', async () => {
		const searches = await create();
		const id = await searches.add({ sku: 'TEST01-001' });

		await searches.remove(id);
		await searches.answer([{ id, answer: { found: null } }]);

		expect(await searches.take(50)).toEqual([]);
	});
}
