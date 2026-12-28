import { ALICE, BOB, DUNK, GAZELLE } from '../domain/collector.fixtures';
import type { Collectors } from '../domain/collectors';

const NOBODY = '00000000-0000-4000-8000-000000000000';

/** What every Collectors does. `create` starts with ALICE, who owns GAZELLE and DUNK, BOB, who owns nothing, and no follow. */
export function itBehavesLikeCollectors(
	create: () => Promise<{ collectors: Collectors; accountId: string }>
) {
	it('searches by part of a username, whatever the case', async () => {
		const { collectors, accountId } = await create();

		expect(await collectors.search(accountId, 'LIC', 0)).toEqual({
			collectors: [ALICE],
			hasMore: false,
		});
		expect(await collectors.search(accountId, 'zed', 0)).toEqual({
			collectors: [],
			hasMore: false,
		});
	});

	it('leaves me out of a search', async () => {
		const { collectors } = await create();

		const { collectors: found } = await collectors.search(
			ALICE.id,
			'alice',
			0
		);
		expect(found).toEqual([]);
	});

	it('finds a collector, and nobody behind an unknown id', async () => {
		const { collectors, accountId } = await create();

		expect(await collectors.find(accountId, ALICE.id)).toEqual(ALICE);
		expect(await collectors.find(accountId, BOB.id)).toEqual(BOB);
		expect(await collectors.find(accountId, NOBODY)).toBeNull();
	});

	it('gives the items of a collector, most recent first', async () => {
		const { collectors } = await create();

		expect(await collectors.itemsOf(ALICE.id)).toEqual([DUNK, GAZELLE]);
		expect(await collectors.itemsOf(BOB.id)).toEqual([]);
	});

	it('counts a follow, until it stops', async () => {
		const { collectors, accountId } = await create();

		await collectors.follow(accountId, ALICE.id);
		expect(await collectors.find(accountId, ALICE.id)).toEqual({
			...ALICE,
			followers: 1,
			isFollowed: true,
		});

		await collectors.unfollow(accountId, ALICE.id);
		expect(await collectors.find(accountId, ALICE.id)).toEqual(ALICE);
	});

	it('tells my follows from the ones of others', async () => {
		const { collectors, accountId } = await create();
		await collectors.follow(BOB.id, ALICE.id);

		expect(await collectors.find(accountId, ALICE.id)).toMatchObject({
			followers: 1,
			isFollowed: false,
		});
		expect(await collectors.find(accountId, BOB.id)).toMatchObject({
			following: 1,
		});
		expect(await collectors.followedBy(accountId)).toEqual([]);
	});

	it('gives the collectors I follow with a glimpse of their items', async () => {
		const { collectors, accountId } = await create();
		await collectors.follow(accountId, ALICE.id);
		await collectors.follow(accountId, BOB.id);

		const followed = await collectors.followedBy(accountId);

		expect(followed).toHaveLength(2);
		expect(followed).toContainEqual({
			id: ALICE.id,
			username: ALICE.username,
			pictureUrl: ALICE.pictureUrl,
			itemCount: 2,
			latestItemAt: DUNK.addedAt,
			latestPictureUrls: [
				DUNK.details.reference.imageUrl,
				GAZELLE.photos[0]?.url,
			],
		});
		expect(followed).toContainEqual({
			id: BOB.id,
			username: BOB.username,
			pictureUrl: null,
			itemCount: 0,
			latestItemAt: null,
			latestPictureUrls: [],
		});
	});
}
