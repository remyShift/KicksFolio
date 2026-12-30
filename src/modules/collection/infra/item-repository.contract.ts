import { changeItem } from '../domain/changed-item';
import type { Item } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import * as fixtures from '../domain/item.fixtures';
import { toNewItem } from '../domain/new-item';
import { aDraft } from '../domain/new-item.fixtures';

/** The backend only knows its own kind of id, and always has a gender. */
function stored(item: Item, digit: number): Item {
	const uuid = (group: string) =>
		`${String(digit).repeat(8)}-${group}-4000-8000-000000000000`;

	return {
		...item,
		id: uuid('0001'),
		addedAt: new Date(item.addedAt).toISOString(),
		photos: item.photos.map((photo) => ({ ...photo, id: uuid('0002') })),
		details: {
			...item.details,
			reference: {
				...item.details.reference,
				id: uuid('0003'),
				gender: 'men',
			},
		},
	};
}

const JORDAN = stored(fixtures.JORDAN, 1);
const AIR_MAX = stored(fixtures.AIR_MAX, 2);
const PEGASUS = stored(fixtures.PEGASUS, 3);
const THEIRS = stored(
	fixtures.anItem({
		ownerId: 'someone-else',
		details: { reference: { brand: { id: 2, name: 'Adidas' } } },
	}),
	4
);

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

		const added = await items.add(
			'me',
			toNewItem(aDraft({ note: 'Found in Seoul' }))
		);

		expect(added).toMatchObject({
			ownerId: 'me',
			condition: 9,
			note: 'Found in Seoul',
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

	it('saves an item with its new photo, and keeps its place', async () => {
		const items = await create();
		const change = aDraft({
			brand: JORDAN.details.reference.brand,
			model: JORDAN.details.reference.model,
			condition: 5,
			pictures: [
				...JORDAN.photos.map(({ url }) => url),
				'file:///sole.jpg',
			],
		});

		const saved = await items.save('me', changeItem(JORDAN, change));

		expect(saved).toMatchObject({ id: JORDAN.id, condition: 5 });
		expect(saved.photos).toEqual([
			...JORDAN.photos,
			{ id: expect.any(String), url: expect.any(String) },
		]);
		expect(saved.details.reference).toEqual(JORDAN.details.reference);
		expect(await items.ownedBy('me')).toEqual([saved, AIR_MAX, PEGASUS]);
	});

	it('corrects the name of the model for this item only', async () => {
		const items = await create();
		const add = () =>
			items.add('me', {
				...toNewItem(aDraft({ model: 'Air Max 97' })),
				estimatedValue: 90,
			});
		const twin = await add();
		const item = await add();
		const correction = aDraft({ model: 'Air Maxx 97', pictures: [] });

		const saved = await items.save('me', changeItem(item, correction));

		expect(saved.details.reference).toEqual({
			...item.details.reference,
			model: 'Air Maxx 97',
		});
		expect(await items.ownedBy('me')).toEqual(
			expect.arrayContaining([saved, twin])
		);
	});

	it('finds the right model of a misspelled name that has nothing to keep', async () => {
		const items = await create();
		const add = (model: string) =>
			items.add('me', toNewItem(aDraft({ model })));
		const right = await add('Air Max 97');
		const item = await add('Air Mxa 97');

		const saved = await items.save(
			'me',
			changeItem(item, aDraft({ model: 'Air Max 97', pictures: [] }))
		);

		expect(saved.details.reference).toEqual(right.details.reference);
	});

	it('moves an item to another reference, and leaves the first as it was', async () => {
		const items = await create();
		const twin = await items.add(
			'me',
			toNewItem(aDraft({ model: 'Air Max 97' }))
		);
		const item = await items.add(
			'me',
			toNewItem(aDraft({ model: 'Air Max 97' }))
		);

		const saved = await items.save(
			'me',
			changeItem(item, aDraft({ model: 'Air Max 98', pictures: [] }))
		);

		expect(saved.details.reference.model).toBe('Air Max 98');
		expect(saved.details.reference.id).not.toBe(twin.details.reference.id);
		expect(await items.ownedBy('me')).toContainEqual(twin);
	});

	it("does not save someone else's item", async () => {
		const items = await create();

		await expect(items.save('me', THEIRS)).rejects.toBeDefined();
		expect(await items.ownedBy('someone-else')).toEqual([THEIRS]);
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
