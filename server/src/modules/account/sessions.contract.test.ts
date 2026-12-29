import { eq } from 'drizzle-orm';

import { createHttpAccounts } from '@/modules/account/infra/http-accounts';
import { createHttpProfiles } from '@/modules/account/infra/http-profiles';
import { createHttpSessions } from '@/modules/account/infra/http-sessions';
import { itBehavesLikeProfiles } from '@/modules/account/infra/profiles.contract';
import { createServer } from '@/platform/server';
import { createSessionCookie } from '@/platform/session-cookie';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { createTestFiles, JPEG, PASSWORD, startApi } from '../../test-api';
import {
	rateLimits,
	sessions as sessionRows,
} from './infra/better-auth/schema';
import { users } from './infra/schema';
import {
	answerForGoogleAndApple,
	appleToken,
	GOOGLE_KEYS,
	googleToken,
} from './test-google-apple';

const ADA = 'ada@example.com';
const PICTURE_URL = 'https://google.test/ada.jpg';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

beforeEach(async () => {
	vi.restoreAllMocks();
	await database.delete(users);
	await database.delete(rateLimits);
	answerForGoogleAndApple(() => googleToken({ picture: PICTURE_URL }));
});

/** Goes from page to page until the one that opens the app, as a browser does. */
async function browse(page: string, serverUrl: string) {
	const proxy = await fetch(page, { redirect: 'manual' });
	const google = new URL(proxy.headers.get('location')!);
	const cookie = proxy.headers.getSetCookie()[0]!.split(';')[0]!;
	const state = encodeURIComponent(google.searchParams.get('state')!);
	const back = await fetch(
		`${serverUrl}/api/auth/callback/google?code=code&state=${state}`,
		{ redirect: 'manual', headers: { cookie } }
	);
	return back.headers.get('location');
}

/** A phone, and what it keeps when the app is closed. */
async function setup() {
	const files = createTestFiles();
	const api = await startApi(database, { files, google: GOOGLE_KEYS });
	const stored = new Map<string, string>();
	const network = { url: api.url };

	const openApp = () => {
		const cookie = createSessionCookie({
			getItem: (key) => stored.get(key) ?? null,
			setItem: (key, value) => void stored.set(key, value),
			deleteItemAsync: async (key) => void stored.delete(key),
		});
		const server = createServer({
			url: network.url,
			readCookie: cookie.read,
			saveCookie: cookie.save,
		});
		const readPicture = vi.fn(async () => new Uint8Array(JPEG).buffer);
		const phone = {
			readPicture,
			askAppleToken: vi.fn<() => Promise<string | null>>(async () =>
				appleToken()
			),
			openSignInPage: vi.fn(async (page: string) =>
				browse(page, api.url)
			),
		};
		const sessions = createHttpSessions(server, cookie);
		const seen: unknown[] = [];
		return {
			accounts: createHttpAccounts(server, phone),
			profiles: createHttpProfiles(server, readPicture),
			sessions,
			server,
			cookie,
			phone,
			seen,
			stop: sessions.follow((session) => seen.push(session)),
		};
	};
	return { api, files, network, openApp };
}

const lastOf = (seen: unknown[], expected: unknown) =>
	vi.waitFor(() => expect(seen.at(-1)).toEqual(expected));

const idOf = async (email: string) =>
	(await database.select().from(users).where(eq(users.email, email)))[0]!.id;

describe('HTTP sessions', () => {
	it('follows who is signed in, until the app is opened again', async () => {
		const { api, openApp } = await setup();
		await api.signUp(ADA);
		const app = openApp();
		await lastOf(app.seen, 'nobody');

		await app.accounts.signIn(ADA, PASSWORD);
		const session = { accountId: await idOf(ADA) };
		await lastOf(app.seen, session);

		const later = openApp();
		await lastOf(later.seen, session);

		await later.sessions.signOut();
		await lastOf(later.seen, 'nobody');
		expect(await database.$count(sessionRows)).toBe(1);
		await lastOf(openApp().seen, 'nobody');
	});

	it('stays signed in without an answer', async () => {
		const { api, network, openApp } = await setup();
		await api.signUp(ADA);
		await openApp().accounts.signIn(ADA, PASSWORD);

		network.url = 'http://127.0.0.1:1';
		const app = openApp();

		await lastOf(app.seen, 'unreachable');
		await expect(app.sessions.signOut()).rejects.toThrow();
		expect(app.cookie.read()).toBeTruthy();
	});

	it('signs out when any call says that the session is over', async () => {
		const { api, openApp } = await setup();
		await api.signUp(ADA);
		const app = openApp();
		await app.accounts.signIn(ADA, PASSWORD);
		await lastOf(app.seen, { accountId: await idOf(ADA) });

		await database.delete(sessionRows);
		await expect(app.server.call('GET', '/v1/wishes')).rejects.toThrow();

		await lastOf(app.seen, 'nobody');
	});

	it('lasts a year after the last day it was used', async () => {
		const { api } = await setup();
		await api.signUp(ADA);

		const [session] = await database.select().from(sessionRows);

		const days = (session!.expiresAt.getTime() - Date.now()) / 86_400_000;
		expect(Math.round(days)).toBe(365);
	});

	it('stops following', async () => {
		const { api, openApp } = await setup();
		await api.signUp(ADA);
		const app = openApp();
		app.stop();

		await app.accounts.signIn(ADA, PASSWORD);
		await app.server.call('GET', '/v1/me');

		expect(app.seen).toEqual([]);
	});
});

describe.each(['google', 'apple'] as const)(
	'signing in with %s',
	(provider) => {
		it('opens an account without a profile', async () => {
			const app = (await setup()).openApp();

			expect(await app.accounts.signInWith(provider)).toBe('signedIn');

			const accountId = await idOf(ADA);
			await lastOf(app.seen, { accountId });
			expect(await app.profiles.mine(accountId)).toBeNull();
		});

		it('does nothing when the person changes their mind', async () => {
			const app = (await setup()).openApp();
			app.phone.askAppleToken.mockResolvedValue(null);
			app.phone.openSignInPage.mockResolvedValue(null);

			expect(await app.accounts.signInWith(provider)).toBe('cancelled');
			expect(app.cookie.read()).toBeNull();
		});

		it('expects the password of an address that nobody confirmed', async () => {
			const { api, openApp } = await setup();
			await api.signUp(ADA);
			const app = openApp();

			await expect(
				app.accounts.signInWith(provider)
			).rejects.toMatchObject({
				refusal: 'passwordExpected',
			});
			expect(app.cookie.read()).toBeNull();
		});
	}
);

it('takes a refusal on the page of Google for a change of mind', async () => {
	const app = (await setup()).openApp();
	app.phone.openSignInPage.mockResolvedValue(
		'kicksfolio://auth?error=access_denied'
	);

	expect(await app.accounts.signInWith('google')).toBe('cancelled');
});

describe('HTTP profiles', () => {
	itBehavesLikeProfiles(async () => {
		const { api, openApp } = await setup();
		const cookies = new Map<string, string>();
		for (const email of [ADA, 'bob@example.com']) {
			const cookie = await api.signUp(email);
			cookies.set(await idOf(email), cookie);
		}
		const { profiles, cookie } = openApp();
		const as = (id: string) => cookie.save(cookies.get(id)!);
		return {
			ids: [...cookies.keys()] as [string, string],
			profiles: {
				mine: (id) => (as(id), profiles.mine(id)),
				create: (id, profile) => (as(id), profiles.create(id, profile)),
				change: (id, changes) => (as(id), profiles.change(id, changes)),
				remove: (id) => (as(id), profiles.remove(id)),
			},
		};
	});

	it('finishes a sign up with the picture of Google', async () => {
		const { files, openApp } = await setup();
		const { accounts, profiles, phone } = openApp();
		await accounts.signInWith('google');
		const id = await idOf(ADA);

		await profiles.create(id, {
			username: 'Ada',
			size: 9.5,
			sizeUnit: 'US',
		});

		expect(phone.readPicture).toHaveBeenCalledWith(PICTURE_URL);
		expect(await profiles.mine(id)).toEqual({
			id,
			email: ADA,
			username: 'Ada',
			size: 9.5,
			sizeUnit: 'US',
			pictureUrl: files.urlOf([...files.saved.keys()][0]!),
			instagram: null,
			isInstagramVisible: true,
		});
	});

	it('changes the picture alone, and removes the old one', async () => {
		const { files, openApp } = await setup();
		const { accounts, profiles, phone } = openApp();
		await accounts.signInWith('google');
		const id = await idOf(ADA);
		await profiles.create(id, {
			username: 'Ada',
			size: 42,
			sizeUnit: 'EU',
		});
		const [old] = files.saved.keys();

		await profiles.change(id, { pictureUri: 'file:///new.jpg' });

		expect(phone.readPicture).toHaveBeenLastCalledWith('file:///new.jpg');
		expect([...files.saved.keys()]).toEqual([
			expect.not.stringMatching(old!),
		]);
		expect(await profiles.mine(id)).toMatchObject({ username: 'Ada' });
	});

	it('changes nothing when the picture cannot be read', async () => {
		const { accounts, profiles, phone } = (await setup()).openApp();
		await accounts.signInWith('google');
		const id = await idOf(ADA);
		await profiles.create(id, {
			username: 'Ada',
			size: 42,
			sizeUnit: 'EU',
		});
		phone.readPicture.mockRejectedValue(new Error('Gone'));

		await expect(
			profiles.change(id, {
				username: 'Ada_90',
				pictureUri: 'file:///new.jpg',
			})
		).rejects.toThrow('Gone');

		expect(await profiles.mine(id)).toMatchObject({ username: 'Ada' });
	});

	it('keeps the picture when the username is taken', async () => {
		const { api, files, openApp } = await setup();
		const bob = await api.signUp('bob@example.com');
		const app = openApp();
		app.cookie.save(bob);
		const profile = { size: 42, sizeUnit: 'EU' as const };
		await app.profiles.create('bob', { ...profile, username: 'Bob' });
		await app.accounts.signInWith('google');
		const id = await idOf(ADA);
		await app.profiles.create(id, { ...profile, username: 'Ada' });
		const before = [...files.saved.keys()];

		await expect(
			app.profiles.change(id, {
				username: 'Bob',
				pictureUri: 'file:///new.jpg',
			})
		).rejects.toMatchObject({ refusal: 'usernameTaken' });

		expect(before).toHaveLength(1);
		expect([...files.saved.keys()]).toEqual(before);
	});

	it('removes the account and its files, however old the session is', async () => {
		const { files, openApp } = await setup();
		const app = openApp();
		await app.accounts.signInWith('google');
		const id = await idOf(ADA);
		await app.profiles.create(id, {
			username: 'Ada',
			size: 42,
			sizeUnit: 'EU',
		});
		await database
			.update(sessionRows)
			.set({ createdAt: new Date('2026-01-01') });

		await app.profiles.remove(id);

		await lastOf(app.seen, 'nobody');
		expect(app.cookie.read()).toBeNull();
		expect(await database.$count(users)).toBe(0);
		expect(files.saved.size).toBe(0);
	});

	it('finishes it without a picture that cannot be read', async () => {
		const { accounts, profiles, phone } = (await setup()).openApp();
		await accounts.signInWith('google');
		phone.readPicture.mockRejectedValue(new Error('No network'));
		const id = await idOf(ADA);

		await profiles.create(id, {
			username: 'Ada',
			size: 42,
			sizeUnit: 'EU',
		});

		expect(await profiles.mine(id)).toMatchObject({ pictureUrl: null });
	});
});
