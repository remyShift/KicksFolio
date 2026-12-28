import type { Item } from '@/modules/collection/domain/item';
import {
	DUNK,
	EVERYTHING,
	GAZELLE,
	OWNER,
} from '@/modules/sharing/domain/shared-collection.fixtures';
import { createHttpSharedCollections } from '@/modules/sharing/infra/http-shared-collections';
import { itBehavesLikeSharedCollections } from '@/modules/sharing/infra/shared-collections.contract';
import { createServer } from '@/platform/server';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { createTestFiles, startApi } from '../../test-api';
import { insertItem } from '../../test-items';
import { profiles, users } from '../account/schema';
import { brands, products } from '../catalog/schema';

/** Where the pictures of the fixtures are. */
const FILES_URL = 'https://images.test';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
	await database.insert(brands).values([
		{ id: 1, name: 'Nike' },
		{ id: 2, name: 'Adidas' },
	]);
});

/** Ada is the `OWNER` of the fixtures. She paid 80 for each item. */
async function start() {
	await database.delete(users);
	await database.delete(products);
	const api = await startApi(database, { files: createTestFiles(FILES_URL) });
	const cookie = await api.signUp('ada@example.com');
	const { id: ownerId } = await (await api.call('/v1/me', { cookie })).json();
	await database.insert(profiles).values({
		userId: ownerId,
		username: OWNER.username,
		size: 42,
		sizeUnit: 'EU',
		instagramUsername: OWNER.instagram,
		isInstagramVisible: true,
		picturePath: 'collector.png',
	});

	const owned: Item[] = [
		{ ...DUNK, ownerId, pricePaid: 80, addedAt: '2026-01-02T00:00:00Z' },
		{ ...GAZELLE, ownerId, pricePaid: 80, addedAt: '2026-01-01T00:00:00Z' },
	];
	for (const item of owned) await insertItem(database, item, FILES_URL);

	const share = (body: unknown, as = cookie) =>
		api.call('/v1/share-links', { method: 'POST', body, cookie: as });
	/** Without an account, as a visitor does. */
	const openNew = async (filters: unknown = EVERYTHING) => {
		const { token } = await (await share(filters)).json();
		return api.call(`/v1/share-links/${token}`);
	};
	return { api, cookie, ownerId, share, openNew };
}

describe('HTTP shared collections', () => {
	itBehavesLikeSharedCollections(async () => {
		const { api, cookie, ownerId } = await start();
		const phoneWith = (session: string | null) =>
			createHttpSharedCollections(
				createServer({ url: api.url, readCookie: () => session }),
				'https://share.test/'
			);

		return {
			accountId: ownerId,
			sharedCollections: {
				share: phoneWith(cookie).share,
				async open(token) {
					const opened = await phoneWith(null).open(token);
					if (!opened) return null;
					// The database chose the id of the owner.
					expect(opened.owner.id).toBe(ownerId);
					return {
						...opened,
						owner: { ...opened.owner, id: OWNER.id },
					};
				},
			},
		};
	});
});

describe('a share link', () => {
	it('never says what the owner paid', async () => {
		const { openNew } = await start();

		const { items } = await (await openNew()).json();

		expect(items).toHaveLength(2);
		for (const item of items) expect(item).not.toHaveProperty('pricePaid');
	});

	it('hides the Instagram account of an owner who keeps it private', async () => {
		const { openNew } = await start();
		await database.update(profiles).set({ isInstagramVisible: false });

		const { owner } = await (await openNew()).json();

		expect(owner.instagram).toBeNull();
	});

	it('stops working when its owner deletes their account', async () => {
		const { api, share } = await start();
		const { token } = await (await share(EVERYTHING)).json();
		await database.delete(users);

		const response = await api.call(`/v1/share-links/${token}`);

		expect(response.status).toBe(404);
	});

	it('needs a username', async () => {
		const { api, share } = await start();
		const bob = await api.signUp('bob@example.com');

		expect((await share(EVERYTHING, bob)).status).toBe(404);
	});

	it.each([
		['no filters', {}],
		['an unknown status', { ...EVERYTHING, statuses: ['sold'] }],
		['too many sizes', { ...EVERYTHING, sizes: Array(51).fill(42) }],
	])('refuses %s', async (_, filters) => {
		const { share } = await start();

		expect((await share(filters)).status).toBe(400);
	});
});
