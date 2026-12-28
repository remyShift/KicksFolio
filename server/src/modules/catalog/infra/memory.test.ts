import { createMemoryReferences } from './memory-references';
import { createMemorySearchCount } from './memory-search-count';
import { itBehavesLikeReferences } from './references.contract';
import { itBehavesLikeASearchCount } from './search-count.contract';

describe('in-memory references', () => {
	itBehavesLikeReferences(async () => createMemoryReferences());
});

describe('in-memory search count', () => {
	itBehavesLikeASearchCount(async (past) => createMemorySearchCount(past));
});
