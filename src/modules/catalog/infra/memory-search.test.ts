import { RUNNER } from '../domain/reference-search.fixtures';
import { createMemorySearch } from './memory-search';
import {
	itBehavesLikeAReferenceSearch,
	RUNNER_BARCODE,
} from './reference-search.contract';

describe('memory search', () => {
	itBehavesLikeAReferenceSearch(async () =>
		createMemorySearch([RUNNER], { [RUNNER_BARCODE]: 'TEST01-001' })
	);
});
