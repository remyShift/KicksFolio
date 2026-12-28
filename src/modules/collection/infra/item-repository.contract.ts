import type { Item } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import { AIR_MAX, anItem, JORDAN, PEGASUS } from '../domain/item.fixtures';
import { toNewItem } from '../domain/new-item';
import { aDraft } from '../domain/new-item.fixtures';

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

	it('adds an item on top of the others', async () => {
		const items = await create();

		const added = await items.add('me', toNewItem(aDraft()));

		expect(added).toMatchObject({
			ownerId: 'me',
			condition: 9,
			details: {
				size: { EU: 42, US: 8.5 },
				reference: { model: 'Air Max 90' },
			},
		});
		expect(added.photos).toHaveLength(1);
		expect(await items.ownedBy('me')).toEqual([
			added,
			JORDAN,
			AIR_MAX,
			PEGASUS,
		]);
	});

	it('shares the reference between two items of the same model', async () => {
		const items = await create();
		const add = (model: string, isForWomen = false) =>
			items.add('me', toNewItem(aDraft({ model, isForWomen })));

		const first = await add('Air Max 95');
		const same = await add(' air max 95');
		const forWomen = await add('Air Max 95', true);

		const { id } = first.details.reference;
		expect(same.details.reference.id).toBe(id);
		expect(forWomen.details.reference.id).not.toBe(id);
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
