import { createMemoryWishes } from './memory-wishes';
import {
	itBehavesLikeAWishRepository,
	KAYANO,
	SAMBA,
} from './wish-repository.contract';

describe('memory wishes', () => {
	itBehavesLikeAWishRepository(async () => ({
		wishes: createMemoryWishes([SAMBA, KAYANO]),
		accountId: 'me',
		otherAccountId: 'someone-else',
	}));
});
