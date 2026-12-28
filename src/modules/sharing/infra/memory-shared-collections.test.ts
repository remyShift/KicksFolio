import {
	DUNK,
	EVERYTHING,
	GAZELLE,
	OWNER,
} from '../domain/shared-collection.fixtures';
import { createMemorySharedCollections } from './memory-shared-collections';

const create = () =>
	createMemorySharedCollections({
		me: { owner: OWNER, items: [DUNK, GAZELLE] },
	});

describe('memory shared collections', () => {
	it('opens what was shared', async () => {
		const sharedCollections = create();
		const all = await sharedCollections.share('me', EVERYTHING);
		const nike = await sharedCollections.share('me', {
			...EVERYTHING,
			brands: ['Nike'],
		});

		expect(await sharedCollections.open(all)).toEqual({
			owner: OWNER,
			items: [DUNK, GAZELLE],
		});
		expect((await sharedCollections.open(nike))?.items).toEqual([DUNK]);
	});

	it('opens nothing with an unknown link', async () => {
		expect(await create().open('unknown')).toBeNull();
	});
});
