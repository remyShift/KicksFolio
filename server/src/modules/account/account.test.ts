import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import {
	cookieOf,
	createTestFiles,
	FILES_URL,
	JPEG,
	PASSWORD,
	startApi,
} from '../../test-api';
import { accounts, sessions } from './infra/better-auth/schema';
import { profiles, users } from './infra/schema';

let database: Database;
let files: ReturnType<typeof createTestFiles>;
let api: Awaited<ReturnType<typeof startApi>>;

beforeAll(async () => {
	database = await createTestDatabase();
});

beforeEach(async () => {
	await database.delete(users);
	files = createTestFiles();
	api = await startApi(database, { files });
});

const PROFILE = {
	username: 'Ada_90',
	size: 42.5,
	sizeUnit: 'EU',
	instagramUsername: 'ada.kicks',
	isInstagramVisible: true,
};

const signIn = (password: string, email = 'ada@example.com') =>
	api.call('/api/auth/sign-in/email', {
		method: 'POST',
		body: { email, password },
	});

const saveProfile = (cookie: string, changes: object = {}) =>
	api.call('/v1/me/profile', {
		method: 'PUT',
		cookie,
		body: { ...PROFILE, ...changes },
	});

const readMe = async (cookie: string) =>
	(await api.call('/v1/me', { cookie })).json();

describe('an account by email', () => {
	it('signs up, signs out and signs in again', async () => {
		const first = await api.signUp('ada@example.com');
		await api.call('/api/auth/sign-out', {
			method: 'POST',
			cookie: first,
			body: {},
		});

		expect((await api.call('/v1/me', { cookie: first })).status).toBe(401);

		const again = cookieOf(await signIn(PASSWORD));
		expect(await readMe(again)).toMatchObject({ email: 'ada@example.com' });
	});

	it('never stores the password as it was typed', async () => {
		await api.signUp('ada@example.com');

		const [account] = await database.select().from(accounts);

		expect(account?.password).toBeTruthy();
		expect(account?.password).not.toContain(PASSWORD);
	});

	it('refuses a wrong password', async () => {
		await api.signUp('ada@example.com');

		expect((await signIn('Wrong-horse-1')).status).toBe(401);
	});

	it('refuses the fourth sign-in in a row from one address', async () => {
		await api.signUp('ada@example.com');

		const statuses: number[] = [];
		for (let tries = 0; tries < 4; tries += 1) {
			statuses.push((await signIn('Wrong-horse-1')).status);
		}

		expect(statuses).toEqual([401, 401, 401, 429]);
	});
});

describe('deleting my account', () => {
	const deleteMe = (cookie: string, password: string) =>
		api.call('/api/auth/delete-user', {
			method: 'POST',
			cookie,
			body: { password },
		});

	it('needs my password', async () => {
		const cookie = await api.signUp('ada@example.com');

		expect((await deleteMe(cookie, 'Wrong-horse-1')).status).toBe(400);
		expect(await database.$count(users)).toBe(1);
	});

	it('removes everything of mine, and nothing of the others', async () => {
		const cookie = await api.signUp('ada@example.com');
		await saveProfile(cookie);
		await api.signUp('bob@example.com');

		expect((await deleteMe(cookie, PASSWORD)).status).toBe(200);

		const left = await database.select().from(users);
		expect(left.map((user) => user.email)).toEqual(['bob@example.com']);
		expect(await database.$count(profiles)).toBe(0);
		expect(await database.$count(accounts)).toBe(1);
		expect(await database.$count(sessions)).toBe(1);
		expect((await api.call('/v1/me', { cookie })).status).toBe(401);
	});
});

describe('my profile', () => {
	it('does not exist until I choose a username', async () => {
		const cookie = await api.signUp('ada@example.com');

		expect(await readMe(cookie)).toEqual({
			id: expect.any(String),
			email: 'ada@example.com',
			providerPictureUrl: null,
			profile: null,
		});
	});

	it('is saved, then replaced', async () => {
		const cookie = await api.signUp('ada@example.com');

		await saveProfile(cookie);
		expect(await readMe(cookie)).toMatchObject({ profile: PROFILE });

		const changes = {
			username: 'ada_91',
			size: 9.5,
			sizeUnit: 'US',
			instagramUsername: null,
		};
		await saveProfile(cookie, changes);
		expect(await readMe(cookie)).toMatchObject({
			profile: { ...PROFILE, ...changes },
		});
	});

	it('refuses the username of someone else, in any case', async () => {
		await saveProfile(await api.signUp('ada@example.com'));
		const bob = await api.signUp('bob@example.com');

		const response = await saveProfile(bob, { username: 'ADA_90' });

		expect(response.status).toBe(409);
		expect(await response.json()).toMatchObject({
			error: { code: 'username_taken' },
		});
	});

	it.each([
		[{ username: 'ab' }, 'username'],
		[{ username: 'thirteen_char' }, 'username'],
		[{ username: 'ada 90' }, 'username'],
		[{ size: 42.3 }, 'size'],
		[{ size: 34.5 }, 'size'],
		[{ size: 50.5 }, 'size'],
		[{ size: 42.5, sizeUnit: 'US' }, 'size'],
		[{ size: 2.5, sizeUnit: 'US' }, 'size'],
		[{ sizeUnit: 'UK' }, 'sizeUnit'],
		[{ instagramUsername: 'not/a/name' }, 'instagramUsername'],
	])('refuses %o and names the field', async (changes, field) => {
		const cookie = await api.signUp('ada@example.com');

		const response = await saveProfile(cookie, changes);

		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({
			error: {
				code: 'invalid_request',
				message: `Missing or invalid: ${field}.`,
			},
		});
	});
});

describe('my picture', () => {
	const send = (cookie: string, body: Buffer = JPEG) =>
		api.call('/v1/me/picture', { method: 'PUT', cookie, body });
	const paths = () => [...files.saved.keys()];
	const readPicture = async (cookie: string) =>
		(await readMe(cookie)).profile.pictureUrl;

	it('replaces the previous one, and stays when the profile changes', async () => {
		const cookie = await api.signUp('ada@example.com');
		await saveProfile(cookie);
		expect(await readPicture(cookie)).toBeNull();

		await send(cookie);
		const { pictureUrl } = await (await send(cookie)).json();
		const saved = await saveProfile(cookie, { username: 'ada_91' });

		expect(await saved.json()).toMatchObject({ pictureUrl });
		expect(await readPicture(cookie)).toBe(pictureUrl);
		expect(paths().map((path) => `${FILES_URL}/${path}`)).toEqual([
			pictureUrl,
		]);
	});

	it('can be removed, twice', async () => {
		const cookie = await api.signUp('ada@example.com');
		await saveProfile(cookie);
		await send(cookie);
		const remove = async () =>
			(await api.call('/v1/me/picture', { method: 'DELETE', cookie }))
				.status;

		expect([await remove(), await remove()]).toEqual([204, 204]);

		expect(await readPicture(cookie)).toBeNull();
		expect(paths()).toEqual([]);
	});

	it('is refused before the profile exists, or when it is not a picture', async () => {
		const cookie = await api.signUp('ada@example.com');
		expect((await send(cookie)).status).toBe(404);

		await saveProfile(cookie);
		expect((await send(cookie, Buffer.from('text'))).status).toBe(400);

		expect(paths()).toEqual([]);
	});

	it('goes with the account', async () => {
		const cookie = await api.signUp('ada@example.com');
		await saveProfile(cookie);
		await send(cookie);

		await api.call('/api/auth/delete-user', {
			method: 'POST',
			cookie,
			body: { password: PASSWORD },
		});

		expect(paths()).toEqual([]);
	});
});

describe('a username', () => {
	const check = async (username: string) =>
		(await api.call(`/v1/usernames/${username}`)).json();

	it('is available until someone takes it, in any case', async () => {
		expect(await check('ada_90')).toEqual({ isAvailable: true });

		await saveProfile(await api.signUp('ada@example.com'));

		expect(await check('ada_90')).toEqual({ isAvailable: false });
	});
});
