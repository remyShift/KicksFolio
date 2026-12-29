import { sql } from 'drizzle-orm';
import { createServer as createHttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { json } from 'node:stream/consumers';

import { createHttpNotifications } from '@/modules/notifications/infra/http-notifications';
import { itBehavesLikeNotifications } from '@/modules/notifications/infra/notifications.contract';
import { createServer } from '@/platform/server';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { startApi } from '../../test-api';
import { profiles, users } from '../account/infra/schema';
import { products, sneakerDetails } from '../catalog/infra/schema';
import { createExpoPush } from './infra/expo-push';
import { devices, notifications } from './infra/schema';

const PRODUCT = '7e000000-0000-4000-8000-000000000001';

/** Answers in place of Expo, over the network. */
let status: number;
let goneTokens: string[];
let pushed: {
	to: string;
	title: string;
	body: string;
	badge: number;
	data: unknown;
}[];
const expo = createHttpServer(async (req, res) => {
	const messages = (await json(req)) as typeof pushed;
	pushed.push(...messages);
	const tickets = messages.map(({ to }) =>
		goneTokens.includes(to)
			? { status: 'error', details: { error: 'DeviceNotRegistered' } }
			: { status: 'ok', id: 'ticket' }
	);
	res.writeHead(status).end(JSON.stringify({ data: tickets }));
});

let database: Database;
let api: Awaited<ReturnType<typeof startApi>>;

beforeAll(async () => {
	await new Promise<void>((resolve) => expo.listen(0, '127.0.0.1', resolve));
	database = await createTestDatabase();
	await database
		.insert(products)
		.values({ id: PRODUCT, brandId: 1, model: 'Dunk Low' });
	await database
		.insert(sneakerDetails)
		.values({ productId: PRODUCT, gender: 'men' });
});

afterAll(() => expo.close());

beforeEach(async () => {
	vi.restoreAllMocks();
	[status, goneTokens, pushed] = [200, [], []];
	await database.delete(users);
	const { port } = expo.address() as AddressInfo;
	api = await startApi(database, {
		sendPush: createExpoPush(`http://127.0.0.1:${port}`),
	});
});

const tokenOf = (username: string) => `ExponentPushToken[${username}]`;

/** With a phone, unless told otherwise. */
async function signUp(username: string, { language = 'en' } = {}) {
	const cookie = await api.signUp(`${username}@example.com`);
	const call = async (method: string, path: string, body?: unknown) => {
		const response = await api.call(path, { method, body, cookie });
		if (!response.ok) throw new Error(await response.text());
		return response;
	};
	const { id } = await (await call('GET', '/v1/me')).json();
	await database.insert(profiles).values({
		userId: id,
		username,
		size: 42,
		sizeUnit: 'EU',
		isInstagramVisible: false,
	});
	const token = encodeURIComponent(tokenOf(username));
	await call('PUT', `/v1/devices/${token}`, { language });

	return {
		id: id as string,
		cookie,
		call,
		follow: (other: { id: string }) =>
			call('PUT', `/v1/follows/${other.id}`),
		addItem: () =>
			call('POST', '/v1/items', {
				condition: 9,
				status: 'rocking',
				pricePaid: null,
				estimatedValue: null,
				photos: [],
				details: {
					size: { EU: 42, US: 8.5 },
					hasOriginalBox: false,
					isDeadstock: false,
					reference: { id: PRODUCT },
				},
			}),
	};
}

describe('HTTP notifications', () => {
	itBehavesLikeNotifications(async () => {
		const me = await signUp('me_myself');
		let others = 0;
		return {
			accountId: me.id,
			notifications: createHttpNotifications(
				createServer({ url: api.url, readCookie: () => me.cookie })
			),
			follow: async () => {
				others += 1;
				await (await signUp(`other_${others}`)).follow(me);
			},
		};
	});
});

describe('a notification', () => {
	it('tells someone who follows them, in the language of their phone', async () => {
		const [ada, bob] = [
			await signUp('ada', { language: 'fr' }),
			await signUp('bob'),
		];

		await bob.follow(ada);

		expect(pushed).toEqual([
			{
				to: tokenOf('ada'),
				title: 'Nouvel abonné',
				body: 'bob a commencé à vous suivre.',
				badge: 1,
				sound: 'default',
				data: { type: 'user_followed', accountId: bob.id },
			},
		]);
	});

	it('comes once from someone who follows again and again', async () => {
		const [ada, bob] = [await signUp('ada'), await signUp('bob')];

		await bob.follow(ada);
		await bob.call('DELETE', `/v1/follows/${ada.id}`);
		await bob.follow(ada);

		expect(pushed).toHaveLength(1);
	});

	it('respects the settings, however the id is written', async () => {
		const [ada, bob] = [await signUp('ada'), await signUp('bob')];
		await ada.call('PATCH', '/v1/me/notification-settings', {
			newFollowers: false,
		});

		await bob.follow({ id: ada.id.toUpperCase() });

		expect(pushed).toEqual([]);
	});

	it('does not come from someone who already follows', async () => {
		const [ada, bob] = [await signUp('ada'), await signUp('bob')];
		await bob.follow(ada);
		await database
			.update(notifications)
			.set({ createdAt: sql`now() - interval '2 days'` });

		await bob.follow(ada);

		expect(pushed).toHaveLength(1);
	});

	it('tells the followers of a new item, once in 15 minutes', async () => {
		const [ada, bob, cleo] = [
			await signUp('ada'),
			await signUp('bob'),
			await signUp('cleo'),
		];
		await bob.follow(ada);
		await cleo.follow(ada);
		await cleo.call('PATCH', '/v1/me/notification-settings', {
			newItems: false,
		});
		pushed = [];

		await Promise.all([ada.addItem(), ada.addItem()]);
		expect(pushed).toMatchObject([
			{
				to: tokenOf('bob'),
				data: { type: 'item_added', accountId: ada.id },
			},
		]);

		await database
			.update(notifications)
			.set({ createdAt: sql`now() - interval '16 minutes'` });
		await ada.addItem();
		expect(pushed).toHaveLength(2);
	});

	it('puts the number of unread notifications on the icon', async () => {
		const [ada, bob, cleo] = [
			await signUp('ada'),
			await signUp('bob'),
			await signUp('cleo'),
		];

		await bob.follow(ada);
		await cleo.follow(ada);
		await ada.call('POST', '/v1/notifications/read');
		await ada.follow(bob);
		await bob.addItem();

		expect(pushed.map(({ to, badge }) => [to, badge])).toEqual([
			[tokenOf('ada'), 1],
			[tokenOf('ada'), 2],
			[tokenOf('bob'), 1],
			[tokenOf('ada'), 1],
		]);
	});

	it('does not stop the item when Expo fails', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const [ada, bob] = [await signUp('ada'), await signUp('bob')];
		await bob.follow(ada);
		status = 500;

		expect((await ada.addItem()).status).toBe(201);
		expect(log).toHaveBeenCalled();
	});

	it('forgets a phone that is gone', async () => {
		const [ada, bob] = [await signUp('ada'), await signUp('bob')];
		goneTokens = [tokenOf('ada')];

		await bob.follow(ada);

		const left = await database.select().from(devices);
		expect(left.map(({ pushToken }) => pushToken)).toEqual([
			tokenOf('bob'),
		]);
	});

	it('follows the phone to the account that signed in last', async () => {
		const [ada, bob, cleo] = [
			await signUp('ada'),
			await signUp('bob'),
			await signUp('cleo'),
		];
		const phone = `/v1/devices/${encodeURIComponent(tokenOf('ada'))}`;
		await bob.call('PUT', phone, { language: 'en' });
		// Too late: the phone is no longer hers.
		await ada.call('DELETE', phone);

		await cleo.follow(ada);
		expect(pushed).toEqual([]);
		await cleo.follow(bob);
		expect(pushed.map(({ to }) => to).sort()).toEqual([
			tokenOf('ada'),
			tokenOf('bob'),
		]);
	});

	it.each([
		['PUT', '/v1/devices/not-a-token', { language: 'en' }],
		['PATCH', '/v1/me/notification-settings', {}],
		['PATCH', '/v1/me/notification-settings', { newItem: true }],
	])('refuses %s %s with %j', async (method, path, body) => {
		const { cookie } = await signUp('ada');

		const response = await api.call(path, { method, body, cookie });

		expect(response.status).toBe(400);
	});
});
