import { eq, sql } from 'drizzle-orm';

import type { Item } from '@/modules/collection/domain/item';
import type { ShareFilters } from '@/modules/sharing/domain/shared-collection';
import {
	DUNK,
	EVERYTHING,
	GAZELLE,
	OWNER,
	TEE,
} from '@/modules/sharing/domain/shared-collection.fixtures';
import { createHttpSharedCollections } from '@/modules/sharing/infra/http-shared-collections';
import { itBehavesLikeSharedCollections } from '@/modules/sharing/infra/shared-collections.contract';
import { createServer } from '@/platform/server';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { createTestFiles, startApi } from '../../test-api';
import { insertItem } from '../../test-items';
import { profiles, users } from '../account/infra/schema';
import { OTHER_BRAND_ID } from '../catalog';
import { products } from '../catalog/infra/schema';
import { createDrizzleClothes } from '../collection/infra/drizzle-clothes';
import {
	clothingItemDetails,
	collectionItems,
	itemPhotos,
} from '../collection/infra/schema';
import { shareLinks } from './infra/schema';

/** Where the pictures of the fixtures are. */
const FILES_URL = 'https://images.test';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

const letDaysPass = async (days: number) => {
	await database.update(shareLinks).set({
		expiresAt: sql`${shareLinks.expiresAt} - ${days}::float * interval '1 day'`,
	});
};

/** Ada is the `OWNER` of the fixtures. She paid 80 for each piece. */
async function start() {
	await database.delete(users);
	await database.delete(products);
	const files = createTestFiles(FILES_URL);
	const api = await startApi(database, { files });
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

	const PRIVATE = { pricePaid: 80, note: 'A gift from my ex' };
	const owned: Item[] = [
		{ ...DUNK, ...PRIVATE, ownerId, addedAt: '2026-01-02T00:00:00Z' },
		{ ...GAZELLE, ...PRIVATE, ownerId, addedAt: '2026-01-01T00:00:00Z' },
	];
	for (const item of owned) await insertItem(database, item, FILES_URL);
	const { id, photos, brand: _, ...tee } = TEE;
	await createDrizzleClothes({ database, files }).save(ownerId, id, {
		...tee,
		...PRIVATE,
		color: 'white',
		brandId: 1,
		unverifiedBrand: null,
	});
	await database.insert(itemPhotos).values({
		id: photos[0]!.id,
		ownerId,
		itemId: id,
		path: 'tee.jpg',
		position: 0,
	});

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
			letDaysPass,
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
	it('never says what the owner paid, nor their note', async () => {
		const { openNew } = await start();

		const { items, clothes } = await (
			await openNew({ ...EVERYTHING, kinds: ['sneakers', 'clothes'] })
		).json();

		expect(items).toHaveLength(2);
		expect(clothes).toHaveLength(1);
		for (const item of [...items, ...clothes]) {
			expect(item).not.toHaveProperty('pricePaid');
			expect(item).not.toHaveProperty('note');
		}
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

	it('works for a week when its owner did not choose', async () => {
		const { api, share } = await start();
		const { token } = await (await share(EVERYTHING)).json();
		const open = () => api.call(`/v1/share-links/${token}`);

		await letDaysPass(6);
		expect((await open()).status).toBe(200);

		await letDaysPass(2);
		expect((await open()).status).toBe(404);
	});

	it('needs a username', async () => {
		const { api, share } = await start();
		const bob = await api.signUp('bob@example.com');

		expect((await share(EVERYTHING, bob)).status).toBe(404);
	});

	it.each([
		['no filters', {}],
		['nothing to show', { ...EVERYTHING, kinds: [] }],
		['an unknown status', { ...EVERYTHING, statuses: ['sold'] }],
		['an unknown lifetime', { ...EVERYTHING, lifetime: 'century' }],
		['too many sizes', { ...EVERYTHING, sizes: Array(51).fill(42) }],
	])('refuses %s', async (_, filters) => {
		const { share } = await start();

		expect((await share(filters)).status).toBe(400);
	});
});

describe('the page of a share link', () => {
	const openPage = async (
		{ api, share }: Awaited<ReturnType<typeof start>>,
		{
			filters = EVERYTHING,
			language = 'en',
		}: { filters?: ShareFilters; language?: string } = {}
	) => {
		const { token } = await (await share(filters)).json();
		const response = await api.call(`/shared.html?token=${token}`, {
			headers: { 'accept-language': language },
		});
		return { token, response, text: await response.text() };
	};

	it('shows the owner and their items to anyone', async () => {
		const { response, text, token } = await openPage(await start());

		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toContain('text/html');
		expect(text).toContain('collector’s collection');
		expect(text).toContain('2 pairs');
		expect(text).toContain('@collector.kicks');
		expect(text).toContain('Nike Dunk Low');
		expect(text).toContain('43 EU · 9.5 US');
		expect(text).toContain('https://images.test/dunk.png');
		expect(text).toContain('https://images.test/gazelle-side.jpg');
		expect(text).toContain(`href="kicksfolio://share-collection/${token}"`);
	});

	it('shows the picture of the catalogue before the photo of the owner, like the app', async () => {
		const started = await start();
		await database.insert(itemPhotos).values({
			ownerId: started.ownerId,
			itemId: DUNK.id,
			path: 'my-dunk.jpg',
			position: 0,
		});

		const { text } = await openPage(started);

		expect(text).toContain('https://images.test/dunk.png');
		expect(text).not.toContain('https://images.test/my-dunk.jpg');
	});

	it('only shows what the filters keep, and never the price paid', async () => {
		const { text } = await openPage(await start(), {
			filters: { ...EVERYTHING, brands: ['Nike'] },
		});

		expect(text).toContain('Dunk Low');
		expect(text).toMatch(/1 pair\b/);
		expect(text).not.toContain('Gazelle');
		// The style has no such number either.
		expect(text).not.toMatch(/\b80\b/);
	});

	const CLOTHES: ShareFilters = { ...EVERYTHING, kinds: ['clothes'] };

	it('shows the clothes that the link chooses', async () => {
		const { text } = await openPage(await start(), {
			filters: CLOTHES,
		});

		expect(text).toContain('<h2>Nike Box logo tee</h2>');
		expect(text).toContain('https://images.test/tee.jpg');
		expect(text).toContain('Size L');
		expect(text).toContain('Rocking · Condition 9/10');
		expect(text).not.toMatch(/\b80\b/);
		expect(text).not.toContain('A gift from my ex');
	});

	it('says that a garment still has its tags, rather than its condition', async () => {
		const started = await start();
		await database.update(clothingItemDetails).set({ hasTags: true });

		const { text } = await openPage(started, { filters: CLOTHES });

		expect(text).toContain('<p>Rocking · DSWT</p>');
	});

	it('calls a garment without a name by its type', async () => {
		const started = await start();
		await database.update(clothingItemDetails).set({ name: null });

		const open = (language: string) =>
			openPage(started, { filters: CLOTHES, language });

		expect((await open('en')).text).toContain('<h2>Nike · Top</h2>');
		expect((await open('fr')).text).toContain('<h2>Nike · Haut</h2>');
	});

	it.each([
		['en', '<p>One size</p>'],
		['fr', '<p>Taille unique</p>'],
	])('says in %s that a garment has one size', async (language, line) => {
		const started = await start();
		await database.update(clothingItemDetails).set({ size: 'ONE SIZE' });

		const { text } = await openPage(started, {
			filters: CLOTHES,
			language,
		});

		expect(text).toContain(line);
	});

	it('names a brand whose letters are inside a word of the name', async () => {
		const started = await start();
		await database
			.update(clothingItemDetails)
			.set({ brandId: null, unverifiedBrand: 'On', name: 'Cotton tee' });

		const { text } = await openPage(started, { filters: CLOTHES });

		expect(text).toContain('<h2>On Cotton tee</h2>');
	});

	it('leaves out what nobody said of a garment', async () => {
		const started = await start();
		await database.update(clothingItemDetails).set({ size: null });
		await database
			.update(collectionItems)
			.set({ condition: null, status: null })
			.where(eq(collectionItems.id, TEE.id));

		const { text } = await openPage(started, { filters: CLOTHES });

		expect(text).toContain('Box logo tee');
		expect(text).not.toContain('Size');
		expect(text).not.toMatch(/<p>\s*<\/p>/);
	});

	it.each<[ShareFilters['kinds'], string, string]>([
		[['sneakers', 'clothes'], 'en', '2 pairs · 1 garment'],
		[['clothes'], 'fr', '1 vêtement'],
	])('counts %s apart (%s)', async (kinds, language, count) => {
		const { text } = await openPage(await start(), {
			filters: { ...EVERYTHING, kinds },
			language,
		});

		expect(text).toMatch(new RegExp(`<p>\\s*${count} ·`));
	});

	it('hides the Instagram account of an owner who keeps it private', async () => {
		const started = await start();
		await database.update(profiles).set({ isInstagramVisible: false });

		expect((await openPage(started)).text).not.toContain('collector.kicks');
	});

	it.each([
		['Nike', 1, 'Air Max 90', 'Nike Air Max 90'],
		['Nike', 1, 'NIKE Air Max 90', 'NIKE Air Max 90'],
		['Nike', 1, 'Dunk Low (Nike)', 'Dunk Low (Nike)'],
		['Other', OTHER_BRAND_ID, 'Salomon XT-6', 'Salomon XT-6'],
	])(
		'names a pair of %s (%i) called "%s"',
		async (_, brandId, model, name) => {
			const started = await start();
			await database.update(products).set({ brandId, model });

			expect((await openPage(started)).text).toContain(
				`<h2>${name}</h2>`
			);
		}
	);

	it('is in the language of the browser', async () => {
		const { text } = await openPage(await start(), {
			language: 'fr-FR,en',
		});

		expect(text).toContain('<html lang="fr">');
		expect(text).toContain('La collection de collector');
	});

	it('shows what people wrote as text, not as HTML', async () => {
		const started = await start();
		await database
			.update(products)
			.set({ model: '"><script>alert(1)</script>' });

		const { text } = await openPage(started);

		expect(text).not.toContain('<script');
		expect(text).toContain('&quot;&gt;&lt;script&gt;');
	});

	it('keeps its address, which holds the token, to itself', async () => {
		const { headers } = (await openPage(await start())).response;

		expect(headers.get('referrer-policy')).toBe('no-referrer');
		expect(headers.get('x-robots-tag')).toBe('noindex');
		expect(headers.get('content-security-policy')).toContain(
			"default-src 'none'"
		);
	});

	it('says that the link may have expired', async () => {
		const { api, share } = await start();
		const { token } = await (await share(EVERYTHING)).json();
		await letDaysPass(8);

		const response = await api.call(`/shared.html?token=${token}`);

		expect(response.status).toBe(404);
		expect(await response.text()).toContain('It may have expired');
	});

	it.each(['', '?token=unknown', '?token=a&token=b'])(
		'says that the link does not work for "%s"',
		async (query) => {
			const { api } = await start();

			const response = await api.call(`/shared.html${query}`);

			expect(response.status).toBe(404);
			expect(await response.text()).toContain('This link does not work');
		}
	);
});
