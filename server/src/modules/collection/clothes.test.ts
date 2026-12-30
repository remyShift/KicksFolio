import { randomUUID } from 'node:crypto';

import { MAX_NOTE_LENGTH } from '@/modules/collection/domain/item';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { createTestFiles, JPEG, startApi } from '../../test-api';
import { users } from '../account/infra/schema';

let database: Database;
let api: Awaited<ReturnType<typeof startApi>>;
let files: ReturnType<typeof createTestFiles>;
let ada: string;

beforeAll(async () => {
	database = await createTestDatabase();
});

beforeEach(async () => {
	await database.delete(users);
	files = createTestFiles();
	api = await startApi(database, { files });
	ada = await api.signUp('ada@example.com');
});

const post = (path: string, body: unknown, cookie = ada) =>
	api.call(path, { method: 'POST', body, cookie });
const put = (id: string, body: unknown, cookie = ada) =>
	api.call(`/v1/clothes/${id}`, { method: 'PUT', body, cookie });
const list = async () =>
	(await api.call('/v1/clothes', { cookie: ada })).json();
const sendPhoto = async (cookie = ada) =>
	(await post('/v1/photos', JPEG, cookie)).json();

async function add(garment: object) {
	const response = await post('/v1/clothes', garment);
	expect(response.status).toBe(201);
	return response.json();
}

const filesKept = () => [...files.saved.keys()].map(files.urlOf);

async function chooseUsername(username: string, cookie: string) {
	const response = await api.call('/v1/me/profile', {
		method: 'PUT',
		body: {
			username,
			size: 42,
			sizeUnit: 'EU',
			instagramUsername: null,
			isInstagramVisible: false,
		},
		cookie,
	});
	expect(response.status).toBe(200);
	return (await api.call('/v1/me', { cookie })).json();
}

/** Its model is described by hand, and joins the catalogue. */
const SNEAKER = {
	condition: 9,
	status: 'rocking',
	pricePaid: null,
	estimatedValue: null,
	photos: [],
	details: {
		size: { EU: 42, US: 8.5 },
		hasOriginalBox: true,
		isDeadstock: false,
		reference: {
			brand: { id: 2 },
			model: 'Gazelle',
			sku: null,
			gender: 'men',
			description: null,
		},
	},
};
const addSneaker = async () => (await post('/v1/items', SNEAKER)).json();
const putSneaker = (id: string) =>
	api.call(`/v1/items/${id}`, { method: 'PUT', body: SNEAKER, cookie: ada });
const sneakers = async () =>
	(await api.call('/v1/items', { cookie: ada })).json();

/** The least that someone says of a garment. */
async function aGarment(change: object = {}, cookie = ada) {
	const photo = await sendPhoto(cookie);
	return { type: 'top', color: 'white', photos: [photo.id], ...change };
}

describe('my clothes', () => {
	it('come back with their photo, their type and their colour', async () => {
		const photo = await sendPhoto();
		const garment = await aGarment({ photos: [photo.id] });

		await add(garment);

		expect(await list()).toEqual([
			{
				id: expect.any(String),
				addedAt: expect.stringMatching(/Z$/),
				type: 'top',
				color: 'white',
				photos: [photo],
				name: null,
				brand: null,
				isUnbranded: false,
				size: null,
				hasTags: false,
				condition: null,
				status: null,
				pricePaid: null,
				note: null,
			},
		]);
	});

	it.each([
		['name', 'Box logo tee'],
		['condition', 9],
		['status', 'selling'],
		['pricePaid', 24.9],
		['note', 'A gift'],
		['hasTags', true],
	])('keep the %s that their owner gives', async (field, value) => {
		await post('/v1/clothes', await aGarment({ [field]: value }));

		expect(await list()).toEqual([
			expect.objectContaining({ [field]: value }),
		]);
	});

	it('have the size of their label, in one way of writing it', async () => {
		await post('/v1/clothes', await aGarment({ size: 'xl/2xl' }));

		expect(await list()).toEqual([
			expect.objectContaining({ size: 'XL/XXL' }),
		]);
	});

	it('have the brand that their owner names', async () => {
		await post('/v1/clothes', await aGarment({ brand: 'nike' }));

		expect(await list()).toEqual([
			expect.objectContaining({
				brand: { name: 'Nike', isVerified: true },
			}),
		]);
	});

	it('keep a brand that the catalogue does not know, to verify', async () => {
		await post('/v1/clothes', await aGarment({ brand: 'Mamie Tricote' }));

		expect(await list()).toEqual([
			expect.objectContaining({
				brand: { name: 'Mamie Tricote', isVerified: false },
			}),
		]);
	});

	it('have a brand to verify, even when it is called Other', async () => {
		await post('/v1/clothes', await aGarment({ brand: 'Other' }));

		expect(await list()).toEqual([
			expect.objectContaining({
				brand: { name: 'Other', isVerified: false },
			}),
		]);
	});

	it('can be without any brand, as their owner says', async () => {
		await post('/v1/clothes', await aGarment({ isUnbranded: true }));

		expect(await list()).toEqual([
			expect.objectContaining({ isUnbranded: true, brand: null }),
		]);
	});

	it.each(['name', 'note'])('have no %s when it is blank', async (field) => {
		await post('/v1/clothes', await aGarment({ [field]: '  ' }));

		expect(await list()).toEqual([
			expect.objectContaining({ [field]: null }),
		]);
	});

	it.each([
		['no photo', { photos: [] }],
		['a photo that was never sent', { photos: [randomUUID()] }],
		['an unknown type', { type: 'spoon' }],
		['a condition over 10', { condition: 11 }],
		['a negative price', { pricePaid: -1 }],
		['a note that is too long', { note: 'x'.repeat(MAX_NOTE_LENGTH + 1) }],
		['a size that no label has', { size: 'huge' }],
		['a size that is too long', { size: `M${' '.repeat(50)}` }],
		['an unknown colour', { color: 'loud' }],
		['a brand without a letter', { brand: '???' }],
		['a brand and none', { brand: 'Nike', isUnbranded: true }],
	])('are refused with %s', async (_, change) => {
		const garment = await aGarment(change);

		expect((await post('/v1/clothes', garment)).status).toBe(400);
		expect(await list()).toEqual([]);
	});

	it('have ten photos at most', async () => {
		const photos = await Promise.all(
			Array.from({ length: 11 }, () => sendPhoto())
		);
		const garment = await aGarment({ photos: photos.map(({ id }) => id) });

		expect((await post('/v1/clothes', garment)).status).toBe(400);
	});

	it('change as their owner says', async () => {
		const garment = await aGarment();
		const { id } = await add(garment);

		const changed = await put(id, { ...garment, color: 'black' });

		expect(changed.status).toBe(200);
		expect(await list()).toEqual([
			expect.objectContaining({ id, color: 'black' }),
		]);
	});

	it('have only the photos of their last change, and the others are gone', async () => {
		const garment = await aGarment();
		const { id } = await add(garment);
		const photo = await sendPhoto();

		await put(id, { ...garment, photos: [photo.id] });

		expect(await list()).toEqual([
			expect.objectContaining({ photos: [photo] }),
		]);
		expect(filesKept()).toEqual([photo.url]);
	});

	it('are removed with their photos, like any piece', async () => {
		const { id } = await add(await aGarment());

		const removed = await api.call(`/v1/items/${id}`, {
			method: 'DELETE',
			cookie: ada,
		});

		expect(removed.status).toBe(204);
		expect(await list()).toEqual([]);
		expect(filesKept()).toEqual([]);
	});

	it('cannot be changed by someone else', async () => {
		const bob = await api.signUp('bob@example.com');
		const mine = await add(await aGarment());
		const theirs = await aGarment({ color: 'black' }, bob);

		expect((await put(mine.id, theirs, bob)).status).toBe(404);

		expect(await list()).toEqual([mine]);
	});

	it('are not the sneakers: neither changes the other', async () => {
		const sneaker = await addSneaker();
		const garment = await add(await aGarment());

		expect((await put(sneaker.id, await aGarment())).status).toBe(404);
		expect((await putSneaker(garment.id)).status).toBe(404);

		expect(await list()).toEqual([garment]);
		expect(await sneakers()).toEqual([sneaker]);
	});
});

describe('what others see of my clothes', () => {
	/** Bob follows Ada. */
	async function startFollowing() {
		const { id: adaId } = await chooseUsername('ada_kicks', ada);
		const bob = await api.signUp('bob@example.com');
		await chooseUsername('bob_kicks', bob);
		await api.call(`/v1/follows/${adaId}`, { method: 'PUT', cookie: bob });
		const read = async (path: string) =>
			(await api.call(path, { cookie: bob })).json();
		return { adaId, read };
	}

	it('is nothing in their feed, not even their number', async () => {
		const { read } = await startFollowing();
		const sneaker = await addSneaker();
		await add(await aGarment());

		const [followed] = await read('/v1/follows');

		expect(followed).toMatchObject({
			itemCount: 1,
			latestItemAt: sneaker.addedAt,
			latestPictureUrls: [null],
		});
	});

	it('is nothing on my profile', async () => {
		const { adaId, read } = await startFollowing();
		const { id } = await addSneaker();
		await add(await aGarment());

		expect(await read(`/v1/collectors/${adaId}/items`)).toEqual([
			expect.objectContaining({ id }),
		]);
	});

	it('is nothing behind a share link', async () => {
		await chooseUsername('ada_kicks', ada);
		const { id } = await addSneaker();
		await add(await aGarment());
		const link = await post('/v1/share-links', {
			brands: [],
			sizes: [],
			conditions: [],
			statuses: [],
		});
		const { token } = await link.json();

		const { items } = await (
			await api.call(`/v1/share-links/${token}`)
		).json();

		expect(items).toEqual([expect.objectContaining({ id })]);
	});

	it('is not announced to those who follow me', async () => {
		const { read } = await startFollowing();
		const unread = async () =>
			(await read('/v1/notifications/unread-count')).count;

		await add(await aGarment());
		expect(await unread()).toBe(0);

		await addSneaker();
		expect(await unread()).toBe(1);
	});
});
