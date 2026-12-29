import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { json } from 'node:stream/consumers';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { type Email, sendWithResend } from '../../email/send-email';
import { cookieOf, PASSWORD, startApi } from '../../test-api';
import { users } from './infra/schema';

const NEW_PASSWORD = 'Another-horse-2';
const ADA = 'ada@example.com';

/** Answers in place of Resend, over the network. */
let status: number;
let sent: (Email & { from: string; authorization?: string })[];
const resend = createServer(async (req, res) => {
	const { authorization } = req.headers;
	sent.push({ ...((await json(req)) as (typeof sent)[0]), authorization });
	res.writeHead(status).end('{}');
});

let database: Database;
let api: Awaited<ReturnType<typeof startApi>>;

beforeAll(async () => {
	await new Promise<void>((resolve) =>
		resend.listen(0, '127.0.0.1', resolve)
	);
	database = await createTestDatabase();
});

afterAll(() => resend.close());

beforeEach(async () => {
	vi.restoreAllMocks();
	[status, sent] = [200, []];
	await database.delete(users);
	const { port } = resend.address() as AddressInfo;
	api = await startApi(database, {
		sendEmail: sendWithResend(
			{ apiKey: 'key', from: 'KicksFolio <hello@example.com>' },
			`http://127.0.0.1:${port}`
		),
	});
});

const post = (path: string, body: object, headers?: Record<string, string>) =>
	api.call(`/api/auth${path}`, { method: 'POST', body, headers });

const signIn = (password: string) =>
	post('/sign-in/email', { email: ADA, password });

const askReset = (email = ADA, headers?: Record<string, string>) =>
	post(
		'/request-password-reset',
		{ email, redirectTo: 'kicksfolio://reset-password' },
		headers
	);

/** Opens the link of the last email, and gives the address it leads to. */
async function openLink() {
	const [link] = /http\S+/.exec(sent.at(-1)!.text)!;
	const { pathname, search } = new URL(link);
	const response = await fetch(`${api.url}${pathname}${search}`, {
		redirect: 'manual',
	});
	return new URL(response.headers.get('location')!);
}

describe('a forgotten password', () => {
	it('is replaced from the link, which opens the app', async () => {
		const oldSession = await api.signUp(ADA);
		await askReset();
		expect(sent.at(-1)).toMatchObject({
			authorization: 'Bearer key',
			from: 'KicksFolio <hello@example.com>',
			to: ADA,
			subject: 'Choose a new password',
		});

		const address = await openLink();
		expect(address.href).toMatch(/^kicksfolio:\/\/reset-password\?token=/);
		const token = address.searchParams.get('token');
		const reset = () =>
			post('/reset-password', { newPassword: NEW_PASSWORD, token });

		expect((await reset()).status).toBe(200);
		expect((await signIn(PASSWORD)).status).toBe(401);
		expect((await signIn(NEW_PASSWORD)).status).toBe(200);
		const me = await api.call('/v1/me', { cookie: oldSession });
		expect(me.status).toBe(401);
		// The link works once.
		expect((await reset()).status).toBe(400);
	});

	it('sends the link nowhere but to the app', async () => {
		await api.signUp(ADA);
		sent = [];

		const response = await post('/request-password-reset', {
			email: ADA,
			redirectTo: 'https://evil.example.com',
		});

		expect(response.status).toBe(403);
		expect(sent).toEqual([]);
	});

	it('answers the same for an address without an account', async () => {
		await api.signUp(ADA);
		sent = [];

		const [known, unknown] = [
			await askReset(),
			await askReset('nobody@example.com'),
		];

		expect(await unknown.text()).toBe(await known.text());
		expect(unknown.status).toBe(known.status);
		expect(sent.map(({ to }) => to)).toEqual([ADA]);
	});

	it('gets an email in the language of the phone', async () => {
		await api.signUp(ADA);

		await askReset(ADA, { 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.8' });

		expect(sent.at(-1)!.subject).toBe('Choisissez un nouveau mot de passe');
	});
});

describe('a new account', () => {
	it('confirms its address from the link', async () => {
		const response = await post('/sign-up/email', {
			email: ADA,
			password: PASSWORD,
			name: '',
			callbackURL: 'kicksfolio://',
		});
		const cookie = cookieOf(response);
		const isConfirmed = async () => {
			const session = await api.call('/api/auth/get-session', { cookie });
			return (await session.json()).user.emailVerified;
		};
		expect(sent.at(-1)).toMatchObject({
			to: ADA,
			subject: 'Confirm your email address',
		});
		expect(await isConfirmed()).toBe(false);

		expect((await openLink()).protocol).toBe('kicksfolio:');
		expect(await isConfirmed()).toBe(true);
	});

	it('is created even when the email does not leave', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		status = 500;

		expect(await api.signUp(ADA)).toBeTruthy();
		expect(log).toHaveBeenCalled();
	});
});
