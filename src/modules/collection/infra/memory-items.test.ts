import { itBehavesLikeAnItemRepository } from './item-repository.contract';
import { createMemoryItems } from './memory-items';

describe('memory items', () => {
	itBehavesLikeAnItemRepository(async (items) => createMemoryItems(items));
});
