import type { PushMessage } from '../../domain/push';
import { createMemoryNotifications } from '../../infra/memory-notifications';
import { createNotifier } from './notify';

const phone = (name: string) => `ExponentPushToken[${name}]`;

/** Bob and Cleo follow Ada. Everyone has a phone. */
async function setUp() {
	const { inbox, devices, age } = createMemoryNotifications();
	const pushed: PushMessage[] = [];
	const sendPush = vi.fn(async (messages: PushMessage[]) => {
		pushed.push(...messages);
		return [] as string[];
	});
	for (const name of ['ada', 'bob', 'cleo']) {
		await devices.add(name, phone(name), 'en');
	}
	const notifier = createNotifier({
		inbox,
		devices,
		sendPush,
		followersOf: async (id) => (id === 'ada' ? ['bob', 'cleo'] : []),
		usernameOf: async (id) => `the_${id}`,
	});
	return { inbox, devices, age, pushed, sendPush, notifier };
}

const log = vi.spyOn(console, 'error').mockImplementation(() => {});

beforeEach(() => log.mockClear());

describe('a new item', () => {
	it('is told to the followers', async () => {
		const { pushed, notifier } = await setUp();

		await notifier.itemAdded('ada');

		expect(pushed).toEqual(
			['bob', 'cleo'].map((name) => ({
				to: phone(name),
				title: 'New from the_ada',
				body: 'the_ada added to their collection.',
				badge: 1,
				data: { type: 'item_added', accountId: 'ada' },
			}))
		);
	});

	it('speaks for the ones added in the next 15 minutes', async () => {
		const { inbox, age, notifier } = await setUp();

		await Promise.all([
			notifier.itemAdded('ada'),
			notifier.itemAdded('ada'),
		]);
		await age(14);
		await notifier.itemAdded('ada');
		expect(await inbox.unreadCount('bob')).toBe(1);

		await age(16);
		await notifier.itemAdded('ada');
		expect(await inbox.unreadCount('bob')).toBe(2);
	});

	it('is not told to those who do not want it', async () => {
		const { inbox, pushed, notifier } = await setUp();
		await inbox.changeSettings('cleo', { newItems: false });

		await notifier.itemAdded('ada');

		expect(pushed.map(({ to }) => to)).toEqual([phone('bob')]);
		expect(await inbox.unreadCount('cleo')).toBe(0);
	});

	it('sends nothing without followers', async () => {
		const { sendPush, notifier } = await setUp();

		await notifier.itemAdded('bob');

		expect(sendPush).not.toHaveBeenCalled();
	});
});

describe('a new follower', () => {
	it('is told to the person followed, once a day', async () => {
		const { pushed, age, notifier } = await setUp();

		await notifier.followed('bob', 'ada');
		await notifier.followed('bob', 'ada');
		await age(23 * 60);
		await notifier.followed('bob', 'ada');
		expect(pushed).toMatchObject([
			{ to: phone('ada'), title: 'New follower' },
		]);

		await age(25 * 60);
		await notifier.followed('bob', 'ada');
		expect(pushed).toHaveLength(2);
	});

	it('tells each person followed', async () => {
		const { pushed, notifier } = await setUp();

		await notifier.followed('bob', 'ada');
		await notifier.followed('bob', 'cleo');

		expect(pushed.map(({ to }) => to)).toEqual([
			phone('ada'),
			phone('cleo'),
		]);
	});

	it('is not told to someone who does not want it', async () => {
		const { inbox, sendPush, notifier } = await setUp();
		await inbox.changeSettings('ada', { newFollowers: false });

		await notifier.followed('bob', 'ada');

		expect(sendPush).not.toHaveBeenCalled();
	});
});

describe('a push', () => {
	it('forgets the phones that are gone', async () => {
		const { devices, sendPush, notifier } = await setUp();
		sendPush.mockResolvedValue([phone('ada')]);

		await notifier.followed('bob', 'ada');

		expect(await devices.of(['ada'])).toEqual([]);
	});

	it('never fails for the person who did something', async () => {
		const { inbox, sendPush, notifier } = await setUp();
		const error = new Error('Expo is down');
		sendPush.mockRejectedValue(error);

		await notifier.followed('bob', 'ada');

		expect(log).toHaveBeenCalledWith(error);
		expect(await inbox.unreadCount('ada')).toBe(1);
	});
});
