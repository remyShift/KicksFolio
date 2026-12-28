import { createMemoryWishes } from './memory-wishes';
import { itBehavesLikeWishes } from './wishes.contract';

describe('in-memory wishes', () => {
	itBehavesLikeWishes(async (known) => ({
		wishes: createMemoryWishes(known),
		accountId: 'ada',
		otherAccountId: 'bob',
	}));
});
