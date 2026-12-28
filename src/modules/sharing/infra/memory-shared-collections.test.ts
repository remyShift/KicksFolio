import { DUNK, GAZELLE, OWNER } from '../domain/shared-collection.fixtures';
import { createMemorySharedCollections } from './memory-shared-collections';
import { itBehavesLikeSharedCollections } from './shared-collections.contract';

describe('memory shared collections', () => {
	itBehavesLikeSharedCollections(async () => ({
		sharedCollections: createMemorySharedCollections({
			me: { owner: OWNER, items: [DUNK, GAZELLE] },
		}),
		accountId: 'me',
	}));
});
