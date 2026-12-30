import type { Garment } from '@/modules/collection/domain/garment';
import { AIR_MAX, JORDAN } from '@/modules/collection/domain/item.fixtures';
import {
	EVERYTHING,
	OWNER,
	TEE,
} from '@/modules/sharing/domain/shared-collection.fixtures';

import { openLink } from './open-link';

const NOW = new Date('2026-12-29T10:00:00Z');

const MY_TEE: Garment = {
	...TEE,
	color: 'white',
	addedAt: '2026-01-01T00:00:00Z',
	pricePaid: 80,
	note: 'A gift from my ex',
};

const setUp = (filters = EVERYTHING, expiresAt: Date | null = null) =>
	openLink({
		links: {
			find: async (token) =>
				token === 'known' ? { owner: OWNER, filters, expiresAt } : null,
		},
		items: {
			list: async (ownerId) =>
				ownerId === OWNER.id ? [JORDAN, AIR_MAX] : [],
		},
		clothes: {
			list: async (ownerId) => (ownerId === OWNER.id ? [MY_TEE] : []),
		},
		now: () => NOW,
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

	it('shows the clothes that it chooses, never their price nor their note', async () => {
		const collection = await setUp({ ...EVERYTHING, kinds: ['clothes'] })(
			'known'
		);

		expect(collection!.clothes).toEqual([TEE]);
	});

	it('shows only what the filters keep', async () => {
		const collection = await setUp({ ...EVERYTHING, brands: ['Nike'] })(
			'known'
		);

		expect(collection!.items.map(({ id }) => id)).toEqual([AIR_MAX.id]);
	});

	it('gives nothing from the moment the link ends', async () => {
		const aMomentLater = new Date(NOW.getTime() + 1);

		expect(await setUp(EVERYTHING, aMomentLater)('known')).not.toBeNull();
		expect(await setUp(EVERYTHING, NOW)('known')).toBeNull();
	});

	it('gives nothing for an unknown token', async () => {
		expect(await setUp()('unknown')).toBeNull();
	});
});
