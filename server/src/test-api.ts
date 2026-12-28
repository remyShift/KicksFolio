import type { AddressInfo } from 'node:net';
import { afterEach } from 'vitest';

import { createApp } from './create-app';
import type { Database } from './database/database';
import type { Route } from './http/route';
import { createAuth } from './modules/account/auth';
import { createRoutes } from './routes';

export const FILES_URL = 'https://files.example.com';
export const PASSWORD = 'Correct-horse-1';

const servers: { close: () => void }[] = [];

afterEach(() => servers.splice(0).forEach((server) => server.close()));

type Call = {
	method?: string;
	body?: unknown;
	/** What `signUp` or a sign-in returned. */
	cookie?: string;
	/** Each address has its own rate limits. */
	ip?: string;
};

let addresses = 0;

/** Starts the real server, on a free port, for the calling test. */
export async function startApi(
	database: Database,
	routes: Route[] = createRoutes(database, FILES_URL)
) {
	const auth = createAuth({
		database,
		url: 'http://127.0.0.1',
		secret: 'only-for-tests-7f3a9c51e8d24b06a1',
	});
	const server = createApp({ auth, database, routes }).listen(0, '127.0.0.1');
	servers.push(server);
	await new Promise((resolve) => server.once('listening', resolve));
	const { port } = server.address() as AddressInfo;

	addresses += 1;
	const testAddress = `10.0.${addresses >> 8}.${addresses & 255}`;

	const call = (
		path: string,
		{ method = 'GET', body, cookie, ip = testAddress }: Call = {}
	) =>
		fetch(`http://127.0.0.1:${port}${path}`, {
			method,
			headers: {
				'x-vercel-forwarded-for': ip,
				origin: 'kicksfolio://',
				...(body !== undefined && {
					'content-type': 'application/json',
				}),
				...(cookie && { cookie }),
			},
			body: typeof body === 'string' ? body : JSON.stringify(body),
		});

	/** Creates an account, and returns the cookie of its session. */
	const signUp = async (email: string) => {
		const response = await call('/api/auth/sign-up/email', {
			method: 'POST',
			body: { email, password: PASSWORD, name: '' },
		});
		if (!response.ok) throw new Error(await response.text());
		return cookieOf(response);
	};

	return { url: `http://127.0.0.1:${port}`, call, signUp };
}

export function cookieOf(response: Response) {
	return response.headers
		.getSetCookie()
		.map((cookie) => cookie.split(';')[0])
		.join('; ');
}
