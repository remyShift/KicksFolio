import {
	KAYANO,
	SAMBA,
} from '@/modules/collection/infra/wish-repository.contract';

import { itBehavesLikeClothes } from './clothes.contract';
import { itBehavesLikeItems } from './items.contract';
import { createMemoryCollection } from './memory-collection';
import { createMemoryWishes } from './memory-wishes';
import { itBehavesLikeWishes } from './wishes.contract';

describe('in-memory wishes', () => {
	itBehavesLikeWishes(async (known) => ({
		wishes: createMemoryWishes(known),
		accountId: 'ada',
		otherAccountId: 'bob',
	}));
});

describe('in-memory clothes', () => {
	itBehavesLikeClothes(async () => ({
		...createMemoryCollection(),
		ada: 'ada',
		bob: 'bob',
	}));
});

describe('in-memory items and photos', () => {
	itBehavesLikeItems(async () => ({
		...createMemoryCollection({
			findReference: (id) =>
				[SAMBA, KAYANO].find((reference) => reference.id === id),
		}),
		ada: 'ada',
		bob: 'bob',
	}));
});
