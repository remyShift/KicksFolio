import type { Collector, VisitedItem } from './collector';

/** A real database takes them too: the ids are UUIDs. */
export const ALICE: Collector = {
	id: 'a11ce000-0000-4000-8000-000000000001',
	username: 'alice',
	pictureUrl: 'https://images.test/alice.png',
	instagram: 'alice.kicks',
	followers: 0,
	following: 0,
	isFollowed: false,
};

export const BOB: Collector = {
	...ALICE,
	id: 'b0b00000-0000-4000-8000-000000000002',
	username: 'bob',
	pictureUrl: null,
	instagram: null,
};

export const DUNK: VisitedItem = {
	id: 'd0000000-0000-4000-8000-000000000001',
	addedAt: '2026-02-02T10:00:00.000Z',
	condition: 9,
	status: 'selling',
	photos: [],
	estimatedValue: 120,
	details: {
		size: { EU: 43, US: 9.5 },
		hasOriginalBox: true,
		isDeadstock: false,
		reference: {
			id: 'c0000000-0000-4000-8000-000000000001',
			brand: { id: 1, name: 'Nike' },
			model: 'Dunk Low',
			sku: null,
			gender: 'men',
			description: null,
			imageUrl: 'https://images.test/dunk.png',
		},
	},
};

export const GAZELLE: VisitedItem = {
	id: 'd0000000-0000-4000-8000-000000000002',
	addedAt: '2026-01-01T10:00:00.000Z',
	condition: 8,
	status: 'rocking',
	photos: [
		{
			id: 'f0000000-0000-4000-8000-000000000001',
			url: 'https://images.test/gazelle-side.jpg',
		},
	],
	estimatedValue: null,
	details: {
		size: { EU: 42, US: 8.5 },
		hasOriginalBox: false,
		isDeadstock: false,
		reference: {
			id: 'c0000000-0000-4000-8000-000000000002',
			brand: { id: 2, name: 'Adidas' },
			model: 'Gazelle',
			sku: null,
			gender: 'women',
			description: null,
			imageUrl: null,
		},
	},
};
