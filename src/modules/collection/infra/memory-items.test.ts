import { AIR_MAX, anItem, JORDAN, PEGASUS } from '../domain/item.fixtures';
import { createMemoryItems } from './memory-items';

describe('memory items', () => {
	it('lists the items of the account, most recent first', async () => {
		const items = createMemoryItems([
			PEGASUS,
			JORDAN,
			anItem({ ownerId: 'someone-else' }),
			AIR_MAX,
		]);

		expect(await items.ownedBy('me')).toEqual([JORDAN, AIR_MAX, PEGASUS]);
	});
});
