import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { createRoutes } from './composition/routes';
import type { Database } from './database/database';
import { createTestDatabase } from './database/test-database';
import type { Route } from './http/route';
import { BusinessError } from './kernel/business-error';
import { noSource } from './modules/catalog/infra/no-source';
import { openNoIssue } from './modules/support/infra/github-issues';
import { createTestFiles, startApi } from './test-api';

let database: Database;
let routes: Route[];

beforeAll(async () => {
	database = await createTestDatabase();
	routes = createRoutes({
		database,
		files: createTestFiles(),
		source: noSource,
		countWithin: async () => true,
		openIssue: openNoIssue,
		sendPush: async () => [],
	});
});

beforeEach(() => {
	vi.restoreAllMocks();
});

describe('the API', () => {
	it('says it is up', async () => {
		const { call } = await startApi(database);

		const response = await call('/v1/health');

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ status: 'ok' });
	});

	it('answers an unknown address with the common error shape', async () => {
		const { call } = await startApi(database);

		const response = await call('/v1/nowhere');

		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({
			error: {
				code: 'not_found',
				message: 'There is nothing at this address.',
			},
		});
	});

	// Grows with the list: a new account route is covered without a new test.
	it('refuses every account route without a session', async () => {
		const { call } = await startApi(database);

		for (const { method, path, access } of routes) {
			if (access === 'public') continue;
			const response = await call(`/v1${path}`, {
				method: method.toUpperCase(),
			});
			expect(response.status, `${method} ${path}`).toBe(401);
		}
	});

	it('opens only these routes to anyone', () => {
		const open = routes
			.filter((route) => route.access === 'public')
			.map((route) => `${route.method} ${route.path}`);

		expect(open).toEqual([
			'get /health',
			'get /usernames/:username',
			'get /share-links/:token',
			'post /bug-reports',
		]);
	});
});

describe('an account route', () => {
	const mine: Route = {
		method: 'get',
		path: '/mine',
		access: 'account',
		handle: (_req, res, account) => {
			res.json(account);
		},
	};

	it('refuses a session that does not exist', async () => {
		const { call } = await startApi(database, { routes: [mine] });

		const response = await call('/v1/mine', {
			cookie: 'better-auth.session_token=invented.signature',
		});

		expect(response.status).toBe(401);
		expect(await response.json()).toMatchObject({
			error: { code: 'unauthenticated' },
		});
	});

	it('gets the account of the session, whatever the request says', async () => {
		const { call, signUp } = await startApi(database, { routes: [mine] });
		const [ada, bob] = [
			await signUp('ada@example.com'),
			await signUp('bob@example.com'),
		];

		const { id: adaId } = await (
			await call('/v1/mine', { cookie: ada })
		).json();
		const { id: bobId } = await (
			await call(`/v1/mine?id=${adaId}&accountId=${adaId}`, {
				cookie: bob,
			})
		).json();

		expect(adaId).toBeTruthy();
		expect(bobId).toBeTruthy();
		expect(bobId).not.toBe(adaId);
	});
});

describe('a limited route', () => {
	const limited: Route = {
		method: 'get',
		path: '/limited',
		access: 'public',
		limit: { calls: 2, seconds: 1 },
		handle: (_req, res) => {
			res.json({});
		},
	};
	const statuses = (responses: Response[]) =>
		responses.map((response) => response.status).sort();

	it('counts simultaneous calls, one address at a time', async () => {
		const { call } = await startApi(database, { routes: [limited] });

		const mine = await Promise.all(
			[1, 2, 3].map(() => call('/v1/limited'))
		);
		const theirs = await call('/v1/limited', { ip: '192.0.2.1' });

		expect(statuses(mine)).toEqual([200, 200, 429]);
		expect(theirs.status).toBe(200);
	});

	it.each([
		['2001:db8:1:2::1', '2001:db8:1:2:ffff::9', 429],
		['2001:db8:1:3::1', '2001:0db8:1:3:0:0:0:9', 429],
		['2001:db8::1', '2001:db8:0:1::1', 200],
		['192.0.2.7', '::ffff:192.0.2.7', 429],
		['192.0.2.8', '192.0.2.9', 200],
	])('after %s used its calls, %s gets %i', async (one, other, status) => {
		const { call } = await startApi(database, {
			routes: [
				{ ...limited, path: '/from', limit: { calls: 2, seconds: 60 } },
			],
		});
		const callFrom = (ip: string) => call('/v1/from', { ip });

		await callFrom(one);
		await callFrom(one);

		expect((await callFrom(other)).status).toBe(status);
	});

	it('can count everyone together', async () => {
		const { call } = await startApi(database, {
			routes: [
				{
					...limited,
					path: '/total',
					totalLimit: { calls: 3, seconds: 60 },
				},
			],
		});
		const callFrom = async (ip: string) =>
			(await call('/v1/total', { ip })).status;

		// The third call from the first address is refused, and does not count.
		for (let calls = 0; calls < 3; calls += 1) await callFrom('192.0.2.1');

		expect(await callFrom('192.0.2.2')).toBe(200);
		expect(await callFrom('192.0.2.3')).toBe(429);
	});

	it('opens again once the time has passed', async () => {
		const { call } = await startApi(database, { routes: [limited] });
		for (let calls = 0; calls < 3; calls += 1) await call('/v1/limited');

		await new Promise((resolve) => setTimeout(resolve, 1100));

		expect((await call('/v1/limited')).status).toBe(200);
	});
});

describe('an error', () => {
	const failing = (error: Error): Route => ({
		method: 'post',
		path: '/fail',
		access: 'public',
		handle: async () => {
			throw error;
		},
	});

	it.each([
		['not_found', 404, 'not_found'],
		['invalid', 400, 'invalid_request'],
		['username_taken', 409, 'username_taken'],
		['limit_reached', 429, 'too_many_requests'],
		['search_unavailable', 503, 'search_unavailable'],
		['reports_unavailable', 503, 'reports_unavailable'],
	] as const)(
		'of the business, such as %s, answers %i with its message',
		async (reason, status, code) => {
			const { call } = await startApi(database, {
				routes: [failing(new BusinessError(reason, 'Not this one.'))],
			});

			const response = await call('/v1/fail', { method: 'POST' });

			expect(response.status).toBe(status);
			expect(await response.json()).toEqual({
				error: { code, message: 'Not this one.' },
			});
		}
	);

	it('is logged and hidden when nobody expected it', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const error = new Error('password=hunter2');
		const { call } = await startApi(database, { routes: [failing(error)] });

		const response = await call('/v1/fail', { method: 'POST' });

		expect(response.status).toBe(500);
		expect(await response.text()).not.toContain('hunter2');
		expect(log).toHaveBeenCalledWith(error);
	});

	it('is ours when a failure on our side has a status', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const error = Object.assign(new Error('No such file'), { status: 404 });
		const { call } = await startApi(database, { routes: [failing(error)] });

		const response = await call('/v1/fail', { method: 'POST' });

		expect(response.status).toBe(500);
		expect(log).toHaveBeenCalledWith(error);
	});

	it('is the caller’s when the address is malformed', async () => {
		const { call } = await startApi(database);

		const response = await call('/v1/usernames/%zz');

		expect(response.status).toBe(400);
	});

	it.each([
		['malformed JSON', '{"secret', 400, 'invalid_request'],
		[
			'a body over the limit',
			JSON.stringify('x'.repeat(200_000)),
			413,
			'payload_too_large',
		],
	])('answers %s without quoting it', async (_, body, status, code) => {
		const { call } = await startApi(database, {
			routes: [failing(new Error('not reached'))],
		});

		const response = await call('/v1/fail', { method: 'POST', body });

		const text = await response.text();
		expect(response.status).toBe(status);
		expect(JSON.parse(text)).toMatchObject({ error: { code } });
		expect(text).not.toContain('secret');
	});
});
