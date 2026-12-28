import { ALICE, BOB, DUNK, GAZELLE } from '../domain/collector.fixtures';
import { itBehavesLikeCollectors } from './collectors.contract';
import { createMemoryCollectors } from './memory-collectors';

describe('memory collectors', () => {
	itBehavesLikeCollectors(async () => ({
		collectors: createMemoryCollectors([ALICE, BOB], {
			[ALICE.id]: [GAZELLE, DUNK],
		}),
		accountId: 'me',
	}));
});
