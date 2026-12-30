import {
	DUNK,
	EVERYTHING,
	GAZELLE,
	OWNER,
	TEE,
} from '../domain/shared-collection.fixtures';
import type { SharedCollections } from '../domain/shared-collections';

const tokenOf = (address: string) =>
	new URL(address).searchParams.get('token') ?? '';

/** What every adapter does. `setup` starts with `OWNER`, who has `DUNK`, `GAZELLE` and `TEE`. */
export function itBehavesLikeSharedCollections(
	setup: () => Promise<{
		sharedCollections: SharedCollections;
		accountId: string;
		/** Makes the links that exist that much older. */
		letDaysPass(days: number): Promise<void>;
	}>
) {
	it('opens the sneakers, and no clothes unless the link chooses them', async () => {
		const { sharedCollections, accountId } = await setup();

		const all = await sharedCollections.share(
			accountId,
			EVERYTHING,
			'week'
		);

		expect(await sharedCollections.open(tokenOf(all))).toEqual({
			owner: OWNER,
			items: [DUNK, GAZELLE],
			clothes: [],
		});
	});

	it('opens only what the filters of the link keep', async () => {
		const { sharedCollections, accountId } = await setup();

		const nike = await sharedCollections.share(
			accountId,
			{
				...EVERYTHING,
				brands: ['Nike'],
			},
			'week'
		);

		const opened = await sharedCollections.open(tokenOf(nike));
		expect(opened?.items).toEqual([DUNK]);
	});

	it('opens the clothes too when the link chooses them', async () => {
		const { sharedCollections, accountId } = await setup();

		const both = await sharedCollections.share(
			accountId,
			{ ...EVERYTHING, kinds: ['sneakers', 'clothes'] },
			'week'
		);

		expect(await sharedCollections.open(tokenOf(both))).toEqual({
			owner: OWNER,
			items: [DUNK, GAZELLE],
			clothes: [TEE],
		});
	});

	it.each([
		['day', 1],
		['week', 7],
		['month', 30],
	] as const)(
		'opens a link of a %s until it ends',
		async (lifetime, days) => {
			const { sharedCollections, accountId, letDaysPass } = await setup();
			const address = await sharedCollections.share(
				accountId,
				EVERYTHING,
				lifetime
			);

			await letDaysPass(days - 0.5);
			expect(
				await sharedCollections.open(tokenOf(address))
			).not.toBeNull();

			await letDaysPass(1);
			expect(await sharedCollections.open(tokenOf(address))).toBeNull();
		}
	);

	it('always opens a permanent link', async () => {
		const { sharedCollections, accountId, letDaysPass } = await setup();
		const address = await sharedCollections.share(
			accountId,
			EVERYTHING,
			'permanent'
		);

		await letDaysPass(3650);

		expect(await sharedCollections.open(tokenOf(address))).not.toBeNull();
	});

	it('opens nothing with an unknown link', async () => {
		const { sharedCollections } = await setup();

		expect(await sharedCollections.open('unknown')).toBeNull();
	});
}
