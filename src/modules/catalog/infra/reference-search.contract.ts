import type { ReferenceSearch } from '../domain/reference-search';
import { RUNNER } from '../domain/reference-search.fixtures';

export const RUNNER_BARCODE = '0123456789012';

/** What every ReferenceSearch does. `create` starts from a world where only RUNNER exists. */
export function itBehavesLikeAReferenceSearch(
	create: () => Promise<ReferenceSearch>
) {
	it('finds a sneaker by its SKU', async () => {
		const search = await create();

		expect(await search.bySku('TEST01-001')).toEqual(RUNNER);
	});

	it('finds a sneaker by its barcode', async () => {
		const search = await create();

		expect(await search.byBarcode(RUNNER_BARCODE)).toEqual(RUNNER);
	});

	it('gives null when nothing matches', async () => {
		const search = await create();

		expect(await search.bySku('NOPE-000')).toBeNull();
		expect(await search.byBarcode('9999999999999')).toBeNull();
	});

	it('is not paused while it answers', async () => {
		const search = await create();

		expect(await search.isPaused()).toBe(false);
	});
}
