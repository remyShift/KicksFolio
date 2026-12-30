import {
	KAYANO,
	SAMBA,
} from '@/modules/collection/infra/wish-repository.contract';

import type { Items, SavedItem } from '../domain/items';
import type { Photos } from '../domain/photos';

const PIECE: SavedItem = {
	condition: 8,
	status: 'rocking',
	pricePaid: 80.5,
	estimatedValue: null,
	note: 'Found in Seoul',
	details: {
		referenceId: SAMBA.id,
		size: { EU: 42, US: 8.5 },
		hasOriginalBox: true,
		isDeadstock: false,
	},
};

const newId = () => crypto.randomUUID();

/** What every `Items` and `Photos` do. `create` starts from a catalogue holding SAMBA and KAYANO. */
export function itBehavesLikeItems(
	create: () => Promise<{
		items: Items;
		photos: Photos;
		ada: string;
		bob: string;
		/** As if this photo had been sent that long ago. */
		age: (photoId: string, hours: number) => Promise<void>;
		urlOf: (path: string) => string;
	}>
) {
	async function start() {
		const stores = await create();
		const { items, photos } = stores;
		return {
			...stores,
			async addItem(ownerId: string, piece = PIECE) {
				const id = newId();
				await items.save(ownerId, id, piece);
				return id;
			},
			async addPhoto(ownerId: string) {
				const id = newId();
				const photo = { id, path: `photos/${id}.jpg` };
				await photos.add(ownerId, photo);
				return photo;
			},
		};
	}

	it('gives an item as it was saved', async () => {
		const { items, ada, addItem } = await start();
		expect(await items.list(ada)).toEqual([]);

		const id = await addItem(ada);

		const { details, ...piece } = PIECE;
		const { size, hasOriginalBox, isDeadstock } = details;
		const saved = {
			...piece,
			id,
			ownerId: ada,
			addedAt: expect.stringMatching(/Z$/),
			photos: [],
			details: { size, hasOriginalBox, isDeadstock, reference: SAMBA },
		};
		expect(await items.list(ada)).toEqual([saved]);
		expect(await items.find(ada, id)).toEqual(saved);
	});

	it('lists the most recent first', async () => {
		const { items, ada, addItem } = await start();
		const first = await addItem(ada);
		const second = await addItem(ada);

		const list = await items.list(ada);
		expect(list.map(({ id }) => id)).toEqual([second, first]);
	});

	it('replaces an item, which keeps its date and its photos', async () => {
		const { items, photos, ada, addItem, addPhoto } = await start();
		const id = await addItem(ada);
		const photo = await addPhoto(ada);
		await photos.attach(ada, id, [photo.id]);
		const before = await items.find(ada, id);

		await items.save(ada, id, {
			...PIECE,
			condition: 3,
			note: null,
			details: { ...PIECE.details, referenceId: KAYANO.id },
		});

		expect(await items.list(ada)).toEqual([
			{
				...before,
				condition: 3,
				note: null,
				details: { ...before!.details, reference: KAYANO },
			},
		]);
	});

	it('leaves the note as it is when nobody says anything of it', async () => {
		const { items, ada, addItem } = await start();
		const { note, ...silent } = PIECE;
		const id = await addItem(ada);
		const neverNoted = await addItem(ada, silent);

		await items.save(ada, id, silent);

		expect((await items.find(ada, id))!.note).toBe(note);
		expect((await items.find(ada, neverNoted))!.note).toBeNull();
	});

	it('shows the name that the owner gives to the model', async () => {
		const { items, ada, addItem } = await start();
		const named = (modelName?: string) => ({
			...PIECE,
			details: { ...PIECE.details, modelName },
		});
		const nameOf = async (id: string) =>
			(await items.find(ada, id))!.details.reference.model;

		const id = await addItem(ada, named('Sambaa'));
		const other = await addItem(ada);
		expect(await nameOf(id)).toBe('Sambaa');
		expect(await nameOf(other)).toBe(SAMBA.model);

		await items.save(ada, id, named());
		expect(await nameOf(id)).toBe(SAMBA.model);
	});

	it('refuses an unknown reference', async () => {
		const { items, ada, addItem } = await start();
		const details = { ...PIECE.details, referenceId: newId() };

		await expect(addItem(ada, { ...PIECE, details })).rejects.toMatchObject(
			{ reason: 'invalid' }
		);
		expect(await items.list(ada)).toEqual([]);
	});

	it('keeps the items of each account apart', async () => {
		const { items, ada, bob, addItem } = await start();
		const id = await addItem(ada);

		expect(await items.list(bob)).toEqual([]);
		expect(await items.find(bob, id)).toBeNull();
		await expect(items.claim(bob, id)).rejects.toMatchObject({
			reason: 'not_found',
		});
		await expect(items.claim(ada, newId())).rejects.toMatchObject({
			reason: 'not_found',
		});
		await items.claim(ada, id);
	});

	it('removes an item with its photos, for its owner only', async () => {
		const { items, photos, ada, bob, addItem, addPhoto } = await start();
		const id = await addItem(ada);
		const photo = await addPhoto(ada);
		await photos.attach(ada, id, [photo.id]);

		expect(await items.remove(bob, id)).toEqual([]);
		expect(await items.list(ada)).toHaveLength(1);

		expect(await items.remove(ada, id)).toEqual([photo.path]);
		expect(await items.list(ada)).toEqual([]);
		expect(await items.remove(ada, id)).toEqual([]);
	});

	it('gives photos to an item, in order, then takes them back', async () => {
		const { items, photos, ada, addItem, addPhoto, urlOf } = await start();
		const id = await addItem(ada);
		const one = await addPhoto(ada);
		const two = await addPhoto(ada);

		expect(await photos.attach(ada, id, [two.id, one.id])).toBe(2);
		expect((await items.find(ada, id))!.photos).toEqual(
			[two, one].map((photo) => ({
				id: photo.id,
				url: urlOf(photo.path),
			}))
		);

		const taken = await photos.detachAll(id);
		expect(taken).toHaveLength(2);
		expect(taken).toEqual(expect.arrayContaining([one, two]));
		expect((await items.find(ada, id))!.photos).toEqual([]);

		await photos.remove([one.id]);
		expect(await photos.attach(ada, id, [one.id, two.id])).toBe(1);
	});

	it('leaves the photos of someone else and of another item', async () => {
		const { photos, ada, bob, addItem, addPhoto } = await start();
		const theirs = await addPhoto(bob);
		const taken = await addPhoto(ada);
		await photos.attach(ada, await addItem(ada), [taken.id]);
		const id = await addItem(ada);

		expect(await photos.attach(ada, id, [theirs.id, taken.id])).toBe(0);
		expect(await photos.attach(ada, id, [])).toBe(0);
		expect(await photos.detachAll(id)).toEqual([]);
	});

	it('names the file of every photo of an account', async () => {
		const { photos, ada, bob, addItem, addPhoto } = await start();
		const taken = await addPhoto(ada);
		const waiting = await addPhoto(ada);
		await addPhoto(bob);
		await photos.attach(ada, await addItem(ada), [taken.id]);

		const paths = await photos.pathsOf(ada);

		expect(paths.sort()).toEqual([taken.path, waiting.path].sort());
	});

	it('removes the photos that no item took in time', async () => {
		const { photos, ada, bob, addItem, addPhoto, age } = await start();
		const forgotten = await addPhoto(ada);
		const recent = await addPhoto(ada);
		const taken = await addPhoto(ada);
		const theirs = await addPhoto(bob);
		await photos.attach(ada, await addItem(ada), [taken.id]);
		for (const { id } of [forgotten, taken, theirs]) await age(id, 25);
		await age(recent.id, 23);

		expect(await photos.removeUnused(ada, 1)).toEqual([forgotten.path]);
		expect(await photos.removeUnused(ada, 1)).toEqual([]);
	});
}
