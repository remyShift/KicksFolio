import { eq, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { MAX_NOTE_LENGTH } from '@/modules/collection/domain/item';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import {
	createTestFiles,
	FILES_URL,
	JPEG,
	PASSWORD,
	startApi,
} from '../../test-api';
import { users } from '../account/infra/schema';
import { products, sneakerDetails } from '../catalog/infra/schema';
import { collectionItems, itemPhotos } from './infra/schema';

const SAMBA = randomUUID();

let database: Database;
let files: ReturnType<typeof createTestFiles>;
let api: Awaited<ReturnType<typeof startApi>>;
let ada: string;

beforeAll(async () => {
	database = await createTestDatabase();
});

beforeEach(async () => {
	vi.restoreAllMocks();
	await database.delete(users);
	await database.delete(products);
	await database
		.insert(products)
		.values({ id: SAMBA, brandId: 2, model: 'Samba OG' });
	await database
		.insert(sneakerDetails)
		.values({ productId: SAMBA, sku: 'B75806', gender: 'men' });
	files = createTestFiles();
	api = await startApi(database, { files });
	ada = await api.signUp('ada@example.com');
});

const NEW_MODEL = {
	brand: { id: 2 },
	model: 'Gazelle',
	sku: null,
	gender: 'men',
	description: null,
};

function anItem({
	details,
	...overrides
}: { details?: object; [field: string]: unknown } = {}) {
	return {
		condition: 9,
		status: 'rocking',
		pricePaid: 80.5,
		estimatedValue: null,
		note: 'Found in Seoul',
		photos: [],
		...overrides,
		details: {
			size: { EU: 42, US: 8.5 },
			hasOriginalBox: true,
			isDeadstock: false,
			reference: { id: SAMBA },
			...details,
		},
	};
}

const post = (path: string, body: unknown, cookie = ada) =>
	api.call(path, { method: 'POST', body, cookie });
const put = (id: string, body: unknown, cookie = ada) =>
	api.call(`/v1/items/${id}`, { method: 'PUT', body, cookie });
const list = async (cookie = ada) =>
	(await api.call('/v1/items', { cookie })).json();

async function add(item: object, cookie = ada) {
	const response = await post('/v1/items', item, cookie);
	expect(response.status).toBe(201);
	return response.json();
}

async function sendPhoto(cookie = ada) {
	const response = await post('/v1/photos', JPEG, cookie);
	expect(response.status).toBe(201);
	return response.json();
}

describe('my items', () => {
	it('come back as they were sent', async () => {
		const photo = await sendPhoto();

		const added = await add(anItem({ photos: [photo.id] }));

		expect(added).toEqual({
			...anItem({ photos: [photo] }),
			id: expect.any(String),
			ownerId: expect.any(String),
			addedAt: expect.stringMatching(/Z$/),
			details: {
				...anItem().details,
				reference: {
					id: SAMBA,
					brand: { id: 2, name: 'Adidas' },
					model: 'Samba OG',
					sku: 'B75806',
					gender: 'men',
					description: null,
					imageUrl: null,
				},
			},
		});
		expect(await list()).toEqual([added]);
	});

	it.each([
		['a condition over 10', { condition: 11 }],
		['an unknown status', { status: 'lost' }],
		['a negative price', { pricePaid: -1 }],
		['a note that is too long', { note: 'x'.repeat(MAX_NOTE_LENGTH + 1) }],
		['the same photo twice', { photos: [SAMBA, SAMBA] }],
		[
			'a size that does not exist',
			{ details: { size: { EU: 60, US: 8 } } },
		],
		[
			'an unknown reference',
			{ details: { reference: { id: randomUUID() } } },
		],
		[
			'an unknown brand',
			{ details: { reference: { ...NEW_MODEL, brand: { id: 99 } } } },
		],
	])('refuse %s', async (_, change) => {
		expect((await post('/v1/items', anItem(change))).status).toBe(400);
		expect(await list()).toEqual([]);
	});

	it('lose their note when it is emptied, not when an app from before the notes leaves it out', async () => {
		const { id } = await add(anItem());
		const noteAfter = async (change: { note?: string }) =>
			(await (await put(id, anItem(change))).json()).note;

		expect(await noteAfter({ note: undefined })).toBe('Found in Seoul');
		expect(await noteAfter({ note: '  ' })).toBeNull();
	});

	it('cannot be changed by someone else, who creates nothing either', async () => {
		const bob = await api.signUp('bob@example.com');
		const mine = await add(anItem());
		const change = anItem({
			condition: 1,
			details: { reference: NEW_MODEL },
		});

		expect((await put(mine.id, change, bob)).status).toBe(404);
		expect((await put(randomUUID(), change)).status).toBe(404);

		expect(await list()).toEqual([mine]);
		expect(await database.$count(products)).toBe(1);
	});
});

describe('the reference of an item', () => {
	const addReference = async (reference: object) =>
		(await add(anItem({ details: { reference } }))).details.reference;

	it('is the one with this SKU, whatever its name', async () => {
		const { id } = await addReference({ ...NEW_MODEL, sku: ' b75806 ' });

		expect(id).toBe(SAMBA);
	});

	it('is created without the picture nor the SKU sent, which nobody checked', async () => {
		const created = await addReference({
			...NEW_MODEL,
			sku: 'UNKNOWN',
			imageUrl: 'https://elsewhere.example.com/picture.jpg',
		});

		expect(created).toMatchObject({
			model: 'Gazelle',
			sku: null,
			imageUrl: null,
		});
	});

	it('has the brand "Other" when its brand is unknown', async () => {
		const { brand } = await addReference({ ...NEW_MODEL, brand: null });

		expect(brand).toEqual({ id: 10, name: 'Other' });
	});

	it('is created once when two people add it at the same time', async () => {
		const bob = await api.signUp('bob@example.com');
		const item = anItem({ details: { reference: NEW_MODEL } });

		const [mine, theirs] = await Promise.all([add(item), add(item, bob)]);

		expect(mine.details.reference.id).toBe(theirs.details.reference.id);
	});
});

describe('the photos', () => {
	const paths = () => [...files.saved.keys()];
	const pathOf = (photo: { url: string }) =>
		photo.url.replace(`${FILES_URL}/`, '');

	it('are kept in the order of the item', async () => {
		const [one, two, three] = [
			await sendPhoto(),
			await sendPhoto(),
			await sendPhoto(),
		];
		const item = await add(anItem({ photos: [one.id, two.id] }));

		const saved = await put(
			item.id,
			anItem({ photos: [three.id, one.id] })
		);

		expect((await saved.json()).photos).toEqual([three, one]);
		// The file of the photo that was taken off is gone too.
		expect(paths().sort()).toEqual([pathOf(one), pathOf(three)].sort());
	});

	it.each([
		['something else than a picture', Buffer.from('<script>'), 400],
		['nothing', Buffer.alloc(0), 400],
		[
			'more than 2 MB',
			Buffer.concat([JPEG, Buffer.alloc(2 * 1024 * 1024)]),
			413,
		],
	])('refuse %s', async (_, body, status) => {
		expect((await post('/v1/photos', body)).status).toBe(status);
		expect(paths()).toEqual([]);
	});

	it('cannot be those of someone else, nor of another item', async () => {
		const bob = await api.signUp('bob@example.com');
		const theirs = await sendPhoto(bob);
		const mine = await sendPhoto();
		const item = await add(anItem({ photos: [mine.id] }));

		for (const { id } of [theirs, mine]) {
			const response = await post('/v1/items', anItem({ photos: [id] }));
			expect(response.status).toBe(400);
		}

		expect(await list()).toEqual([item]);
	});

	it('go with their item', async () => {
		const photo = await sendPhoto();
		const item = await add(anItem({ photos: [photo.id] }));
		const bob = await api.signUp('bob@example.com');
		const remove = (cookie: string) =>
			api.call(`/v1/items/${item.id}`, { method: 'DELETE', cookie });

		expect((await remove(bob)).status).toBe(204);
		expect(paths()).toEqual([pathOf(photo)]);

		expect((await remove(ada)).status).toBe(204);
		expect(paths()).toEqual([]);
		expect(await database.$count(itemPhotos)).toBe(0);
	});

	it('do not bring back an item when their files cannot be removed', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const photo = await sendPhoto();
		const item = await add(anItem({ photos: [photo.id] }));
		const error = new Error('Storage is down');
		files.remove = async () => {
			throw error;
		};

		const response = await api.call(`/v1/items/${item.id}`, {
			method: 'DELETE',
			cookie: ada,
		});

		expect(response.status).toBe(204);
		expect(await list()).toEqual([]);
		expect(log).toHaveBeenCalledWith(error);
	});

	it('are removed a day later when no item took them', async () => {
		const abandoned = await sendPhoto();
		const waiting = await sendPhoto();
		const kept = await sendPhoto();
		await add(anItem({ photos: [kept.id] }));
		for (const { id } of [abandoned, kept]) {
			await database
				.update(itemPhotos)
				.set({ receivedAt: sql`now() - interval '25 hours'` })
				.where(eq(itemPhotos.id, id));
		}

		const last = await sendPhoto();

		expect(paths()).toEqual([waiting, kept, last].map(pathOf));
	});

	it('go with the account, which stays when they cannot', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const photo = await sendPhoto();
		await sendPhoto();
		await add(anItem({ photos: [photo.id] }));
		const deleteMe = () =>
			post('/api/auth/delete-user', { password: PASSWORD });
		const { remove } = files;

		files.remove = async () => {
			throw new Error('Storage is down');
		};
		expect((await deleteMe()).ok).toBe(false);
		expect(await list()).toHaveLength(1);

		files.remove = remove;
		expect((await deleteMe()).status).toBe(200);
		expect(paths()).toEqual([]);
		expect(await database.$count(collectionItems)).toBe(0);
	});
});
