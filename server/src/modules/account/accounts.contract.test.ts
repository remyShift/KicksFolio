import {
	ADA,
	itBehavesLikeAccounts,
} from '@/modules/account/infra/accounts.contract';
import { createHttpAccounts } from '@/modules/account/infra/http-accounts';
import { createServer } from '@/platform/server';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import type { Email } from '../../email/send-email';
import { createTestFiles, JPEG, startApi } from '../../test-api';
import { rateLimits } from './infra/better-auth/schema';
import { profiles, users } from './infra/schema';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

/** A phone where nobody is signed in, and a server without any account. */
async function setup({
	readPicture = async () => new Uint8Array(JPEG).buffer,
}: { readPicture?: () => Promise<ArrayBuffer> } = {}) {
	await database.delete(users);
	await database.delete(rateLimits);
	const emails: Email[] = [];
	const files = createTestFiles();
	const api = await startApi(database, {
		files,
		sendEmail: async (email) => {
			emails.push(email);
		},
	});
	const session = { cookie: null as string | null };
	const server = createServer({
		url: api.url,
		readLanguage: () => 'fr',
		readCookie: () => session.cookie,
		saveCookie: (cookie) => {
			session.cookie = cookie;
		},
	});
	const accounts = createHttpAccounts(server, {
		readPicture,
		askAppleToken: async () => null,
		openSignInPage: async () => null,
	});

	/** Opens the last email in the browser, which gives the address back to the app. */
	const linkSentTo = async (email: string) => {
		const text = emails.filter(({ to }) => to === email).at(-1)?.text;
		const link = /https?:\S+/.exec(text ?? '')?.[0];
		if (!link) return null;
		const { pathname, search } = new URL(link);
		const page = await fetch(`${api.url}${pathname}${search}`, {
			redirect: 'manual',
		});
		return page.headers.get('location');
	};
	return { accounts, linkSentTo, server, session, files, emails };
}

const refusal = (reason: string) => ({ refusal: reason });

describe('HTTP accounts', () => {
	itBehavesLikeAccounts(setup);

	it('opens a session with the profile and the picture', async () => {
		const { accounts, server, session, files } = await setup();

		const result = await accounts.signUp({
			...ADA,
			pictureUri: 'file:///ada.jpg',
		});

		expect(result).toEqual({ isPictureSaved: true });
		expect(files.saved.size).toBe(1);
		expect(await server.call('GET', '/v1/me')).toMatchObject({
			email: ADA.email,
			profile: { username: 'Ada_90', size: 42.5, sizeUnit: 'EU' },
		});

		session.cookie = null;
		await accounts.signIn(ADA.email, ADA.password);
		expect(await server.call('GET', '/v1/me')).toMatchObject({
			email: ADA.email,
		});
	});

	it('keeps a US size as it was typed', async () => {
		const { accounts, server } = await setup();

		await accounts.signUp({ ...ADA, size: 9.5, sizeUnit: 'US' });

		expect(await server.call('GET', '/v1/me')).toMatchObject({
			profile: { size: 9.5, sizeUnit: 'US' },
		});
	});

	it('keeps the account when its picture is not saved', async () => {
		const { accounts } = await setup({
			readPicture: async () => {
				throw new Error('No such file');
			},
		});

		const result = await accounts.signUp({
			...ADA,
			pictureUri: 'file:///gone.jpg',
		});

		expect(result).toEqual({ isPictureSaved: false });
		await accounts.signIn(ADA.email, ADA.password);
	});

	it('opens the session once the account is complete', async () => {
		const { accounts, server, session } = await setup({
			readPicture: async () => {
				expect(session.cookie).toBeNull();
				return new Uint8Array(JPEG).buffer;
			},
		});

		await accounts.signUp({ ...ADA, pictureUri: 'file:///ada.jpg' });

		expect(await server.call('GET', '/v1/me')).toMatchObject({
			profile: { pictureUrl: expect.stringContaining('profiles/') },
		});
	});

	it('leaves the email free when the profile is refused', async () => {
		const { accounts } = await setup();

		await expect(
			accounts.signUp({ ...ADA, size: 99 })
		).rejects.toMatchObject({ code: 'invalid_request' });

		await accounts.signUp(ADA);
		expect(await database.$count(profiles)).toBe(1);
	});

	it('gets its emails in the language of the app', async () => {
		const { accounts, emails } = await setup();
		await accounts.signUp(ADA);

		await accounts.sendResetLink(ADA.email);

		expect(emails.map(({ subject }) => subject)).toEqual([
			'Confirmez votre adresse email',
			'Choisissez un nouveau mot de passe',
		]);
	});

	it('uses the link of an email once', async () => {
		const { accounts, linkSentTo } = await setup();
		await accounts.signUp(ADA);
		await accounts.sendResetLink(ADA.email);
		const link = accounts.readResetLink(
			(await linkSentTo(ADA.email)) ?? ''
		);
		if (!('key' in link)) throw new Error(link.problem);
		await accounts.resetPassword(link.key, 'Another-horse-2');

		await expect(
			accounts.resetPassword(link.key, 'Third-horse-3')
		).rejects.toMatchObject(refusal('linkExpired'));
		expect(
			accounts.readResetLink((await linkSentTo(ADA.email)) ?? '')
		).toEqual({ problem: 'expired' });
	});

	it('refuses a username that is taken before opening an account', async () => {
		const { accounts } = await setup();
		await accounts.signUp(ADA);

		await expect(
			accounts.signUp({ ...ADA, email: 'bob@example.com' })
		).rejects.toMatchObject(refusal('usernameTaken'));
		expect(await database.$count(users)).toBe(1);
	});
});
