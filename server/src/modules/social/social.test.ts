import { eq } from 'drizzle-orm';

import {
	ALICE,
	BOB,
	DUNK,
	GAZELLE,
} from '@/modules/social/domain/collector.fixtures';
import type { Collectors } from '@/modules/social/domain/collectors';
import { itBehavesLikeCollectors } from '@/modules/social/infra/collectors.contract';
import { createHttpCollectors } from '@/modules/social/infra/http-collectors';
import { createServer } from '@/platform/server';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { createTestFiles, startApi } from '../../test-api';
import { insertItem } from '../../test-items';
import { profiles, users } from '../account/infra/schema';
import { products } from '../catalog/infra/schema';

/** Where the pictures of the fixtures are. */
const FILES_URL = 'https://images.test';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

async function start() {
	await database.delete(users);
	await database.delete(products);
	const api = await startApi(database, { files: createTestFiles(FILES_URL) });

	const signUp = async (
		username: string,
		pictureUrl: string | null = null
	) => {
		const cookie = await api.signUp(`${username}@example.com`);
		const { id } = await (await api.call('/v1/me', { cookie })).json();
		await database.insert(profiles).values({
			userId: id,
			username,
			size: 42,
			sizeUnit: 'EU',
			instagramUsername: `${username}.kicks`,
			isInstagramVisible: username === ALICE.username,
			picturePath: pictureUrl?.replace(`${FILES_URL}/`, ''),
		});
		const call = (method: string, path: string) =>
			api.call(path, { method, cookie });
		return { id: id as string, cookie, call };
	};
	return { api, signUp };
}

describe('HTTP collectors', () => {
	itBehavesLikeCollectors(async () => {
		const { api, signUp } = await start();
		const me = await signUp('me_myself');
		const alice = await signUp(ALICE.username, ALICE.pictureUrl);
		const bob = await signUp(BOB.username);
		for (const item of [GAZELLE, DUNK]) {
			await insertItem(
				database,
				{ ...item, ownerId: alice.id, pricePaid: 80, note: null },
				FILES_URL
			);
		}

		// The database chose the ids of the accounts, the contract has its own.
		const ids = [
			[alice.id, ALICE.id],
			[bob.id, BOB.id],
		] as const;
		const toOurs = (id: string) =>
			ids.find(([, theirs]) => theirs === id)?.[0] ?? id;
		const toTheirs = <T>(answer: T): T =>
			JSON.parse(
				ids.reduce(
					(text, [ours, theirs]) => text.replaceAll(ours, theirs),
					JSON.stringify(answer)
				)
			);
		// One phone has one session. Here each account has its own.
		const phoneOf = (accountId: string) => {
			const account = [me, alice, bob].find(
				({ id }) => id === toOurs(accountId)
			);
			return createHttpCollectors(
				createServer({
					url: api.url,
					readCookie: () => account!.cookie,
				})
			);
		};
		const collectors: Collectors = {
			search: async (by, text, page) =>
				toTheirs(await phoneOf(by).search(by, text, page)),
			find: async (by, id) =>
				toTheirs(await phoneOf(by).find(by, toOurs(id))),
			itemsOf: async (id) => phoneOf(me.id).itemsOf(toOurs(id)),
			followedBy: async (by) =>
				toTheirs(await phoneOf(by).followedBy(by)),
			follow: (by, id) => phoneOf(by).follow(by, toOurs(id)),
			unfollow: (by, id) => phoneOf(by).unfollow(by, toOurs(id)),
		};
		return { collectors, accountId: me.id };
	});
});

describe('the collectors', () => {
	it('never say what someone paid, nor their note', async () => {
		const { signUp } = await start();
		const ada = await signUp('ada');
		const bob = await signUp('bob');
		await insertItem(
			database,
			{
				...DUNK,
				ownerId: bob.id,
				pricePaid: 80,
				note: 'A gift from my ex',
			},
			FILES_URL
		);

		const response = await ada.call(
			'GET',
			`/v1/collectors/${bob.id}/items`
		);

		const [item] = await response.json();
		expect(item).toMatchObject({ id: DUNK.id });
		expect(item).not.toHaveProperty('pricePaid');
		expect(item).not.toHaveProperty('note');
	});

	it('come 20 at a time', async () => {
		const { signUp } = await start();
		const ada = await signUp('ada');
		const others = Array.from({ length: 21 }, (_, index) => ({
			id: crypto.randomUUID(),
			name: '',
			email: `kicks${index}@example.com`,
		}));
		await database.insert(users).values(others);
		await database.insert(profiles).values(
			others.map(({ id }, index) => ({
				userId: id,
				username: `kicks_${index}`,
				size: 42,
				sizeUnit: 'EU' as const,
				isInstagramVisible: false,
			}))
		);
		const search = async (text: string, page: number) => {
			const query = `search=${encodeURIComponent(text)}&page=${page}`;
			const answer = await ada.call('GET', `/v1/collectors?${query}`);
			const { collectors, hasMore } = await answer.json();
			return [collectors.length, hasMore];
		};

		expect(await search('kicks', 0)).toEqual([20, true]);
		expect(await search('kicks', 1)).toEqual([1, false]);
		// A wildcard is a plain character.
		expect(await search('s_1', 0)).toEqual([11, false]);
		expect(await search('%%', 0)).toEqual([0, false]);

		// Exactly a page: nothing follows.
		await database.delete(users).where(eq(users.id, others[0]!.id));
		expect(await search('kicks', 0)).toEqual([20, false]);
	});

	it('are followed once, by someone else who exists', async () => {
		const { signUp } = await start();
		const ada = await signUp('ada');
		const bob = await signUp('bob');
		const follow = async (id: string) =>
			(await ada.call('PUT', `/v1/follows/${id}`)).status;

		expect(await follow(bob.id)).toBe(204);
		expect(await follow(bob.id)).toBe(204);
		expect(await follow(ada.id)).toBe(400);
		expect(await follow(ada.id.toUpperCase())).toBe(400);
		expect(await follow(crypto.randomUUID())).toBe(404);
		const followed = await ada.call('GET', '/v1/follows');
		expect(await followed.json()).toHaveLength(1);
	});

	it('show a glimpse of the 4 latest items only', async () => {
		const { signUp } = await start();
		const ada = await signUp('ada');
		const bob = await signUp('bob');
		await ada.call('PUT', `/v1/follows/${bob.id}`);
		for (const day of [1, 2, 3, 4, 5]) {
			await insertItem(
				database,
				{
					...DUNK,
					id: crypto.randomUUID(),
					ownerId: bob.id,
					pricePaid: null,
					note: null,
					addedAt: `2026-01-0${day}T00:00:00.000Z`,
					details: {
						...DUNK.details,
						reference: {
							...DUNK.details.reference,
							id: crypto.randomUUID(),
							imageUrl: `https://images.test/${day}.png`,
						},
					},
				},
				FILES_URL
			);
		}

		const response = await ada.call('GET', '/v1/follows');

		expect(await response.json()).toMatchObject([
			{
				itemCount: 5,
				latestItemAt: '2026-01-05T00:00:00.000Z',
				latestPictureUrls: [5, 4, 3, 2].map(
					(day) => `https://images.test/${day}.png`
				),
			},
		]);
	});
});
