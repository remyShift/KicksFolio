import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { cookieOf, startApi } from '../../test-api';
import { accounts } from './infra/better-auth/schema';
import { users } from './infra/schema';
import {
	answerForGoogleAndApple,
	appleToken,
	GOOGLE_KEYS,
	googleToken,
} from './test-google-apple';

const ADA = 'ada@example.com';

let database: Database;
let api: Awaited<ReturnType<typeof startApi>>;
let googleAnswer: string;

beforeAll(async () => {
	database = await createTestDatabase();
});

beforeEach(async () => {
	vi.restoreAllMocks();
	await database.delete(users);
	googleAnswer = googleToken();
	answerForGoogleAndApple(() => googleAnswer);
	api = await startApi(database, {
		google: GOOGLE_KEYS,
	});
});

const signInWithApple = (token: string) =>
	api.call('/api/auth/sign-in/social', {
		method: 'POST',
		body: { provider: 'apple', idToken: { token } },
	});

const readMe = async (cookie: string) =>
	(await api.call('/v1/me', { cookie })).json();

describe('Apple', () => {
	it('opens an account without a profile, always the same', async () => {
		const first = await signInWithApple(appleToken());
		const second = await signInWithApple(appleToken());

		const me = await readMe(cookieOf(first));
		expect(me).toMatchObject({ email: ADA, profile: null });
		expect(await readMe(cookieOf(second))).toEqual(me);
	});

	it.each([
		['another app', { aud: 'com.example.other' }],
		['someone else than Apple', { iss: 'https://example.com' }],
	])('refuses a token for or from %s', async (_, claims) => {
		const response = await signInWithApple(appleToken(claims));

		expect(response.status).toBe(401);
		expect(await database.$count(users)).toBe(0);
	});
});

/** What the app and its browser do, up to the address that opens the app again. */
async function signInWithGoogle() {
	const start = await api.call('/api/auth/sign-in/social', {
		method: 'POST',
		body: { provider: 'google', callbackURL: 'kicksfolio://auth' },
	});
	const { url } = await start.json();
	expect(new URL(url).origin).toBe('https://accounts.google.com');

	const page = await fetch(
		`${api.url}/api/auth/expo-authorization-proxy?authorizationURL=${encodeURIComponent(url)}`,
		{ redirect: 'manual' }
	);
	expect(page.headers.get('location')).toBe(url);

	const state = new URL(url).searchParams.get('state')!;
	const back = await fetch(
		`${api.url}/api/auth/callback/google?code=code&state=${encodeURIComponent(state)}`,
		{ redirect: 'manual', headers: { cookie: cookieOf(page) } }
	);
	return new URL(back.headers.get('location')!);
}

/** The app reads its session in the address. */
const sessionIn = (address: URL) =>
	/better-auth\.session_token=[^;]+/.exec(
		address.searchParams.get('cookie') ?? ''
	)?.[0];

describe('Google', () => {
	it('comes back to the app with a session', async () => {
		const address = await signInWithGoogle();

		expect(address.href).toMatch(/^kicksfolio:\/\/auth\?/);
		expect(await readMe(sessionIn(address)!)).toMatchObject({
			email: ADA,
			profile: null,
		});
	});

	it('gives a token that nobody can read in the database', async () => {
		await signInWithGoogle();

		const [account] = await database.select().from(accounts);
		expect(account!.accessToken).toEqual(expect.any(String));
		// What `answerForGoogleAndApple` gives.
		expect(account!.accessToken).not.toBe('access');
	});

	it('joins the account of an address that was confirmed', async () => {
		const mine = await api.signUp(ADA);
		await database.update(users).set({ emailVerified: true });

		const address = await signInWithGoogle();

		expect((await readMe(sessionIn(address)!)).id).toBe(
			(await readMe(mine)).id
		);
	});

	it('does not join an account that anyone could have made with this address', async () => {
		await api.signUp(ADA);

		const address = await signInWithGoogle();

		expect(address.searchParams.get('error')).toBeTruthy();
		expect(sessionIn(address)).toBeUndefined();
	});

	it('is refused without its keys', async () => {
		const { call } = await startApi(database);

		const response = await call('/api/auth/sign-in/social', {
			method: 'POST',
			body: { provider: 'google', callbackURL: 'kicksfolio://auth' },
		});

		expect(response.status).toBe(404);
	});
});
