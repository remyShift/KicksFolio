import type { Item } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import { AIR_MAX, anItem, JORDAN, PEGASUS } from '../domain/item.fixtures';

const THEIRS = anItem({ id: 'theirs', ownerId: 'someone-else' });

/** What every ItemRepository does. */
export function itBehavesLikeAnItemRepository(
	createWith: (items: Item[]) => Promise<ItemRepository>
) {
	const create = () => createWith([PEGASUS, JORDAN, THEIRS, AIR_MAX]);

	it('lists the items of the account, most recent first', async () => {
		const items = await create();

		expect(await items.ownedBy('me')).toEqual([JORDAN, AIR_MAX, PEGASUS]);
		expect(await items.ownedBy('nobody')).toEqual([]);
	});

	it('removes an item, and accepts to remove it again', async () => {
		const items = await create();

		await items.remove('me', JORDAN.id);
		await items.remove('me', JORDAN.id);

		expect(await items.ownedBy('me')).toEqual([AIR_MAX, PEGASUS]);
	});

	it("leaves someone else's items alone", async () => {
		const items = await create();

		await items.remove('me', THEIRS.id);

		expect(await items.ownedBy('someone-else')).toEqual([THEIRS]);
	});
}
