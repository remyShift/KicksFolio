import {
	DUNK,
	EVERYTHING,
	GAZELLE,
	OWNER,
} from '../domain/shared-collection.fixtures';
import type { SharedCollections } from '../domain/shared-collections';

const tokenOf = (address: string) =>
	new URL(address).searchParams.get('token') ?? '';

/** What every adapter does. `setup` starts with `OWNER`, who has `DUNK` and `GAZELLE`. */
export function itBehavesLikeSharedCollections(
	setup: () => Promise<{
		sharedCollections: SharedCollections;
		accountId: string;
	}>
) {
	it('opens what was shared', async () => {
		const { sharedCollections, accountId } = await setup();

		const all = await sharedCollections.share(accountId, EVERYTHING);

		expect(await sharedCollections.open(tokenOf(all))).toEqual({
			owner: OWNER,
			items: [DUNK, GAZELLE],
		});
	});

	it('opens only what the filters of the link keep', async () => {
		const { sharedCollections, accountId } = await setup();

		const nike = await sharedCollections.share(accountId, {
			...EVERYTHING,
			brands: ['Nike'],
		});

		const opened = await sharedCollections.open(tokenOf(nike));
		expect(opened?.items).toEqual([DUNK]);
	});

	it('opens nothing with an unknown link', async () => {
		const { sharedCollections } = await setup();

		expect(await sharedCollections.open('unknown')).toBeNull();
	});
}
