import { SAMBA } from '@/modules/collection/infra/wish-repository.contract';

import { createMemoryReferences } from '../../../catalog/infra/memory-references';
import { createMemoryCollection } from '../../infra/memory-collection';
import { type ItemToSave, saveItem } from './save-item';

const PIECE: ItemToSave = {
	condition: 8,
	status: 'rocking',
	pricePaid: null,
	estimatedValue: null,
	note: null,
	photos: [],
	details: {
		reference: { id: SAMBA.id },
		size: { EU: 42, US: 8.5 },
		hasOriginalBox: true,
		isDeadstock: false,
	},
};

const GAZELLE = {
	brand: { id: 2 },
	model: 'Gazelle',
	sku: null,
	gender: 'men',
	description: null,
} as const;

async function setUp() {
	const references = createMemoryReferences([SAMBA]);
	const { items, photos } = createMemoryCollection({
		findReference: references.byId,
	});
	const forget = vi.fn(async (_paths: string[]) => {});
	const tellFollowers = vi.fn(async (_ownerId: string) => {});
	let isOpen = false;
	const save = saveItem({
		together: async (work) => {
			isOpen = true;
			const result = await work({ items, photos, references });
			isOpen = false;
			return result;
		},
		files: {
			remove: async (paths) => {
				// A file cannot come back if the rest is undone.
				expect(isOpen).toBe(false);
				await forget(paths);
			},
		},
		tellFollowers,
	});
	for (const id of ['one', 'two', 'three']) {
		await photos.add('ada', { id, path: `${id}.jpg` });
	}
	return { items, photos, references, forget, tellFollowers, save };
}

describe('saving an item', () => {
	it('adds it, and tells the followers', async () => {
		const { items, tellFollowers, save } = await setUp();

		const item = await save({ ownerId: 'ada' }, PIECE);

		expect(item).toMatchObject({ ownerId: 'ada', condition: 8 });
		expect(await items.list('ada')).toEqual([item]);
		expect(tellFollowers).toHaveBeenCalledExactlyOnceWith('ada');
	});

	it('changes the one named, without telling anyone', async () => {
		const { items, tellFollowers, save } = await setUp();
		const { id } = await save({ ownerId: 'ada' }, PIECE);
		tellFollowers.mockClear();

		const changed = await save(
			{ ownerId: 'ada', itemId: id },
			{ ...PIECE, condition: 2 }
		);

		expect(changed).toMatchObject({ id, condition: 2 });
		expect(await items.list('ada')).toEqual([changed]);
		expect(tellFollowers).not.toHaveBeenCalled();
	});

	it('creates nothing for an item of someone else', async () => {
		const { references, save } = await setUp();
		const { id } = await save({ ownerId: 'ada' }, PIECE);
		const details = { ...PIECE.details, reference: GAZELLE };

		await expect(
			save({ ownerId: 'bob', itemId: id }, { ...PIECE, details })
		).rejects.toMatchObject({ reason: 'not_found' });
		expect(await references.claimModels(2, 'men')).toEqual([
			{ id: SAMBA.id, model: SAMBA.model },
		]);
	});

	it('finds or creates the reference it describes', async () => {
		const { save } = await setUp();
		const details = { ...PIECE.details, reference: GAZELLE };

		const first = await save({ ownerId: 'ada' }, { ...PIECE, details });
		const second = await save({ ownerId: 'bob' }, { ...PIECE, details });

		expect(first.details.reference).toMatchObject({ model: 'Gazelle' });
		expect(second.details.reference).toEqual(first.details.reference);
	});

	it('keeps the name its owner corrected, on the same reference', async () => {
		const { references, save } = await setUp();
		const reference = { id: SAMBA.id, model: 'Sambaa' };

		const item = await save(
			{ ownerId: 'ada' },
			{ ...PIECE, details: { ...PIECE.details, reference } }
		);

		expect(item.details.reference).toEqual({ ...SAMBA, model: 'Sambaa' });
		expect(references.byId(SAMBA.id)).toEqual(SAMBA);
	});

	it('gives it exactly the photos named, in order', async () => {
		const { forget, save } = await setUp();
		const { id } = await save(
			{ ownerId: 'ada' },
			{ ...PIECE, photos: ['one', 'two'] }
		);

		const changed = await save(
			{ ownerId: 'ada', itemId: id },
			{ ...PIECE, photos: ['three', 'one'] }
		);

		expect(changed.photos.map((photo) => photo.id)).toEqual([
			'three',
			'one',
		]);
		expect(forget).toHaveBeenLastCalledWith(['two.jpg']);
	});

	it.each([
		['someone else', { ownerId: 'bob' }],
		['another item', { ownerId: 'ada' }],
	])('refuses the photo of %s', async (_, address) => {
		const { forget, tellFollowers, save } = await setUp();
		await save({ ownerId: 'ada' }, { ...PIECE, photos: ['one'] });
		forget.mockClear();
		tellFollowers.mockClear();

		await expect(
			save(address, { ...PIECE, photos: ['one'] })
		).rejects.toMatchObject({ reason: 'invalid' });
		expect(forget).not.toHaveBeenCalled();
		expect(tellFollowers).not.toHaveBeenCalled();
	});
});
