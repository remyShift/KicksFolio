import type { Devices } from '../domain/devices';
import type { Inbox } from '../domain/inbox';
import type { Notice } from '../domain/notice';

const phone = (name: string) => `ExponentPushToken[${name}]`;

/** What every `Inbox` and `Devices` do. */
export function itBehavesLikeAnInbox(
	create: () => Promise<{
		inbox: Inbox;
		devices: Devices;
		ada: string;
		bob: string;
		/** As if everything had been told that long ago. */
		age: (minutes: number) => Promise<void>;
	}>
) {
	async function start() {
		const stores = await create();
		const { inbox, ada } = stores;
		const tell = (recipientId: string, notice: Notice) =>
			inbox.inTurn(notice.actorId, (notices) =>
				notices.add(notice, [recipientId])
			);
		const isRecent = (
			notice: Notice & { recipientId?: string },
			minutes: number
		) => inbox.inTurn(ada, (notices) => notices.isRecent(notice, minutes));
		return { ...stores, tell, isRecent };
	}

	it('counts what is new, until it is read', async () => {
		const { inbox, ada, bob, tell } = await start();
		const notice: Notice = { type: 'item_added', actorId: bob };
		expect(await inbox.unreadCount(ada)).toBe(0);

		await tell(ada, notice);
		await tell(ada, notice);
		expect(await inbox.unreadCount(ada)).toBe(2);
		expect(await inbox.unreadCount(bob)).toBe(0);

		await inbox.markAllRead(ada);
		expect(await inbox.unreadCount(ada)).toBe(0);
	});

	it('knows what was told lately', async () => {
		const { ada, bob, tell, isRecent, age } = await start();
		const notice: Notice = { type: 'item_added', actorId: bob };
		expect(await isRecent(notice, 15)).toBe(false);

		await tell(ada, notice);
		await age(14);

		expect(await isRecent(notice, 15)).toBe(true);
		expect(await isRecent({ ...notice, recipientId: ada }, 15)).toBe(true);
		expect(await isRecent({ ...notice, recipientId: bob }, 15)).toBe(false);
		expect(await isRecent({ ...notice, type: 'user_followed' }, 15)).toBe(
			false
		);
		expect(await isRecent({ ...notice, actorId: ada }, 15)).toBe(false);

		await age(16);
		expect(await isRecent(notice, 15)).toBe(false);
	});

	it('makes two calls for the same person wait for each other', async () => {
		const { inbox, ada, bob } = await start();
		const notice: Notice = { type: 'item_added', actorId: bob };
		const tellOnce = () =>
			inbox.inTurn(bob, async (notices) => {
				if (await notices.isRecent(notice, 15)) return;
				await notices.add(notice, [ada]);
			});

		await Promise.all([tellOnce(), tellOnce()]);

		expect(await inbox.unreadCount(ada)).toBe(1);
	});

	it('changes only the settings it is given', async () => {
		const { inbox, ada, bob } = await start();
		expect(await inbox.settings(ada)).toBeNull();

		await inbox.changeSettings(ada, { newFollowers: false });
		await inbox.changeSettings(ada, { newItems: true });

		const chosen = { newItems: true, newFollowers: false };
		expect(await inbox.settings(ada)).toEqual(chosen);
		const both = await inbox.inTurn(ada, (notices) =>
			notices.settingsOf([ada, bob])
		);
		expect([...both]).toEqual([[ada, chosen]]);
	});

	it('finds the phones of these accounts, with what they have not read', async () => {
		const { devices, ada, bob, tell } = await start();
		await devices.add(ada, phone('ada'), 'fr');
		await devices.add(bob, phone('bob'), 'en');
		await tell(ada, { type: 'user_followed', actorId: bob });

		expect(await devices.of([ada])).toEqual([
			{ pushToken: phone('ada'), language: 'fr', unread: 1 },
		]);
		expect(await devices.of([ada, bob])).toHaveLength(2);
		expect(await devices.of([])).toEqual([]);
	});

	it('gives a phone to the last account and language', async () => {
		const { devices, ada, bob } = await start();
		await devices.add(ada, phone('one'), 'fr');
		await devices.add(bob, phone('one'), 'en');
		// Too late: the phone is no longer hers.
		await devices.remove(ada, phone('one'));

		expect(await devices.of([ada, bob])).toEqual([
			{ pushToken: phone('one'), language: 'en', unread: 0 },
		]);

		await devices.remove(bob, phone('one'));
		await devices.remove(bob, phone('one'));
		expect(await devices.of([bob])).toEqual([]);
	});

	it('forgets the phones that are gone', async () => {
		const { devices, ada } = await start();
		await devices.add(ada, phone('old'), 'en');
		await devices.add(ada, phone('new'), 'en');

		await devices.forget([phone('old')]);
		await devices.forget([]);

		expect(await devices.of([ada])).toMatchObject([
			{ pushToken: phone('new') },
		]);
	});
}
