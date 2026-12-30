import {
	DUNK,
	GAZELLE,
	OWNER,
	TEE,
} from '../domain/shared-collection.fixtures';
import { createMemorySharedCollections } from './memory-shared-collections';
import { itBehavesLikeSharedCollections } from './shared-collections.contract';

const DAY = 24 * 60 * 60 * 1000;

describe('memory shared collections', () => {
	itBehavesLikeSharedCollections(async () => {
		let now = Date.parse('2026-12-29T10:00:00Z');

		return {
			sharedCollections: createMemorySharedCollections(
				{
					me: {
						owner: OWNER,
						items: [DUNK, GAZELLE],
						clothes: [TEE],
					},
				},
				() => new Date(now)
			),
			accountId: 'me',
			letDaysPass: async (days) => {
				now += days * DAY;
			},
		};
	});
});
