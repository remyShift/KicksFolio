import type { AddressInfo } from 'node:net';
import { afterEach } from 'vitest';

import { createRemoveFilesOf } from './composition/remove-files-of';
import { createPages, createRoutes } from './composition/routes';
import { createApp } from './create-app';
import { createCountWithin } from './database/count-within';
import type { Database } from './database/database';
import type { SendEmail } from './email/send-email';
import { CLIENT_IP_HEADER } from './http/rate-limit';
import type { Route } from './http/route';
import type { Files } from './kernel/files';
import type { CountWithin } from './kernel/limit';
import {
	answerWith,
	createAuth,
	type GoogleKeys,
	readAccountWith,
} from './modules/account/infra/better-auth';
import type { SneakerSource } from './modules/catalog';
import { noSource } from './modules/catalog/infra/no-source';
import type { SendPush } from './modules/notifications';
import type { OpenIssue } from './modules/support/domain/bug-report';
import { openNoIssue } from './modules/support/infra/github-issues';

export const FILES_URL = 'https://files.example.com';

/** Files in memory, as a map from path to content. */
export function createTestFiles(url = FILES_URL) {
	const saved = new Map<string, Buffer>();
	const files: Files = {
		urlOf: (path) => `${url}/${encodeURI(path)}`,
		save: async (path, content) => {
			saved.set(path, content);
		},
		remove: async (paths) => {
			for (const path of paths) saved.delete(path);
		},
	};
	return { ...files, saved };
}

/** The start of a JPEG, which is all the server looks at. */
export const JPEG = Buffer.from('ffd8ffe000104a464946', 'hex');
export const PASSWORD = 'Correct-horse-1';

const servers: { close: () => void }[] = [];

afterEach(() => {
	for (const server of servers.splice(0)) server.close();
});

type Call = {
	method?: string;
	body?: unknown;
	headers?: Record<string, string>;
	/** What `signUp` or a sign-in returned. */
	cookie?: string;
	/** Each address has its own rate limits. */
	ip?: string;
};

let addresses = 0;

/** Starts the real server, on a free port, for the calling test. */
export async function startApi(
	database: Database,
	{
		files = createTestFiles(),
		source = noSource,
		openIssue = openNoIssue,
		sendPush = async () => [],
		sendEmail = async () => {},
		google,
		countWithin = createCountWithin(database),
		routes = createRoutes({
			database,
			files,
			source,
			countWithin,
			openIssue,
			sendPush,
		}),
	}: {
		files?: Files;
		source?: SneakerSource;
		openIssue?: OpenIssue;
		sendPush?: SendPush;
		sendEmail?: SendEmail;
		google?: GoogleKeys;
		countWithin?: CountWithin;
		routes?: Route[];
	} = {}
) {
	const auth = createAuth({
		database,
		url: 'http://127.0.0.1',
		secret: 'only-for-tests-7f3a9c51e8d24b06a1',
		clientIpHeader: CLIENT_IP_HEADER,
		beforeDelete: createRemoveFilesOf({ database, files }),
		sendEmail,
		google,
	});
	const server = createApp({
		answerAuth: answerWith(auth),
		readAccount: readAccountWith(auth),
		countWithin,
		routes,
		pages: createPages({ database, files }),
	}).listen(0, '127.0.0.1');
	servers.push(server);
	await new Promise((resolve) => server.once('listening', resolve));
	const { port } = server.address() as AddressInfo;

	addresses += 1;
	const testAddress = `10.0.${addresses >> 8}.${addresses & 255}`;

	const call = (
		path: string,
		{ method = 'GET', body, headers, cookie, ip = testAddress }: Call = {}
	) =>
		fetch(`http://127.0.0.1:${port}${path}`, {
			method,
			headers: {
				'x-vercel-forwarded-for': ip,
				origin: 'kicksfolio://',
				...(body !== undefined && {
					'content-type': Buffer.isBuffer(body)
						? 'application/octet-stream'
						: 'application/json',
				}),
				...(cookie && { cookie }),
				...headers,
			},
			body:
				typeof body === 'string' || Buffer.isBuffer(body)
					? (body as BodyInit)
					: JSON.stringify(body),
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
