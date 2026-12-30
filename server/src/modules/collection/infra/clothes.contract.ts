import type { Clothes, SavedGarment } from '../domain/clothes';
import type { Photos } from '../domain/photos';

const PIECE = {
	type: 'top',
	color: 'white',
	name: 'Box logo tee',
	size: 'L',
	hasTags: true,
	condition: 9,
	status: 'rocking',
	pricePaid: 40.5,
	note: 'Found in Seoul',
	isUnbranded: false,
} as const;

/** Of Nike. */
const TEE: SavedGarment = { ...PIECE, brandId: 1, unverifiedBrand: null };

const newId = () => crypto.randomUUID();

/** What every `Clothes` does. */
export function itBehavesLikeClothes(
	create: () => Promise<{
		clothes: Clothes;
		photos: Photos;
		ada: string;
		bob: string;
		urlOf: (path: string) => string;
	}>
) {
	async function start() {
		const stores = await create();
		return {
			...stores,
			async addGarment(ownerId: string) {
				const id = newId();
				await stores.clothes.save(ownerId, id, TEE);
				return id;
			},
		};
	}

	it('gives a garment as it was saved, with its photo', async () => {
		const { clothes, photos, ada, urlOf, addGarment } = await start();
		const id = await addGarment(ada);
		const photo = { id: newId(), path: 'photos/tee.jpg' };
		await photos.add(ada, photo);
		await photos.attach(ada, id, [photo.id]);

		const saved = {
			...PIECE,
			brand: { name: 'Nike', isVerified: true },
			id,
			addedAt: expect.stringMatching(/Z$/),
			photos: [{ id: photo.id, url: urlOf(photo.path) }],
		};
		expect(await clothes.list(ada)).toEqual([saved]);
		expect(await clothes.find(ada, id)).toEqual(saved);
	});

	it('lists the most recent first', async () => {
		const { clothes, ada, addGarment } = await start();
		const first = await addGarment(ada);
		const second = await addGarment(ada);

		const list = await clothes.list(ada);
		expect(list.map(({ id }) => id)).toEqual([second, first]);
	});

	it('replaces a garment, which keeps its date', async () => {
		const { clothes, ada, addGarment } = await start();
		const id = await addGarment(ada);
		const before = await clothes.find(ada, id);

		await clothes.save(ada, id, { ...TEE, color: 'black', note: null });

		expect(await clothes.list(ada)).toEqual([
			{ ...before, color: 'black', note: null },
		]);
	});

	it('tells a brand to verify from a known one', async () => {
		const { clothes, ada, addGarment } = await start();
		const id = await addGarment(ada);

		await clothes.save(ada, id, {
			...PIECE,
			brandId: null,
			unverifiedBrand: 'Mamie Tricote',
		});

		expect((await clothes.find(ada, id))!.brand).toEqual({
			name: 'Mamie Tricote',
			isVerified: false,
		});
	});

	it('keeps the clothes of each account apart', async () => {
		const { clothes, ada, bob, addGarment } = await start();
		const id = await addGarment(ada);

		expect(await clothes.list(bob)).toEqual([]);
		expect(await clothes.find(bob, id)).toBeNull();
		await expect(clothes.claim(bob, id)).rejects.toMatchObject({
			reason: 'not_found',
		});
		await clothes.claim(ada, id);
	});
}
