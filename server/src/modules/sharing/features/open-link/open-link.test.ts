import { AIR_MAX, JORDAN } from '@/modules/collection/domain/item.fixtures';
import {
	EVERYTHING,
	OWNER,
} from '@/modules/sharing/domain/shared-collection.fixtures';

import { openLink } from './open-link';

const setUp = (filters = EVERYTHING) =>
	openLink({
		links: {
			find: async (token) =>
				token === 'known' ? { owner: OWNER, filters } : null,
		},
		items: {
			list: async (ownerId) =>
				ownerId === OWNER.id ? [JORDAN, AIR_MAX] : [],
		},
	});

describe('opening a link', () => {
	it('shows the owner and their items, never the price paid', async () => {
		const collection = await setUp()('known');

		expect(collection!.owner).toEqual(OWNER);
		expect(collection!.items.map(({ id }) => id)).toEqual([
			JORDAN.id,
			AIR_MAX.id,
		]);
		for (const item of collection!.items) {
			expect(item).not.toHaveProperty('pricePaid');
		}
	});

	it('shows only what the filters keep', async () => {
		const collection = await setUp({ ...EVERYTHING, brands: ['Nike'] })(
			'known'
		);

		expect(collection!.items.map(({ id }) => id)).toEqual([AIR_MAX.id]);
	});

	it('gives nothing for an unknown token', async () => {
		expect(await setUp()('unknown')).toBeNull();
	});
});
