import { createMemoryReferences } from './memory-references';
import { createMemorySearchCount } from './memory-search-count';
import { createMemoryWaitingSearches } from './memory-waiting-searches';
import { itBehavesLikeReferences } from './references.contract';
import { itBehavesLikeASearchCount } from './search-count.contract';
import { itBehavesLikeWaitingSearches } from './waiting-searches.contract';

describe('in-memory references', () => {
	itBehavesLikeReferences(async () => createMemoryReferences());
});

describe('in-memory search count', () => {
	itBehavesLikeASearchCount(async (past) => createMemorySearchCount(past));
});

describe('in-memory waiting searches', () => {
	itBehavesLikeWaitingSearches(async () => createMemoryWaitingSearches());
});
