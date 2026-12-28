import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createApp } from './create-app';
import { HttpError } from './http/errors';
import type { ReadAccount, Route } from './http/route';
import { routes } from './routes';

const nobody: ReadAccount = async () => null;

const servers: { close: () => void }[] = [];

afterEach(() => {
	servers.splice(0).forEach((server) => server.close());
	vi.restoreAllMocks();
});

async function start(routes: Route[], readAccount = nobody) {
	const server = createApp({ routes, readAccount }).listen(0, '127.0.0.1');
	servers.push(server);
	await new Promise((resolve) => server.once('listening', resolve));
	const { port } = server.address() as AddressInfo;

	return (path: string, init?: RequestInit) =>
		fetch(`http://127.0.0.1:${port}${path}`, init);
}

describe('the API', () => {
	it('says it is up', async () => {
		const call = await start(routes);

		const response = await call('/v1/health');

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ status: 'ok' });
	});

	it('answers an unknown address with the common error shape', async () => {
		const call = await start(routes);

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
		const call = await start(routes);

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

		expect(open).toEqual(['get /health']);
	});
});

describe('an account route', () => {
	const handle = vi.fn<Extract<Route, { access: 'account' }>['handle']>(
		(_req, res, account) => {
			res.json(account);
		}
	);
	const mine: Route = {
		method: 'get',
		path: '/mine',
		access: 'account',
		handle,
	};

	afterEach(() => handle.mockClear());

	it('does not run without a session', async () => {
		const call = await start([mine]);

		const response = await call('/v1/mine');

		expect(response.status).toBe(401);
		expect(await response.json()).toMatchObject({
			error: { code: 'unauthenticated' },
		});
		expect(handle).not.toHaveBeenCalled();
	});

	it('gets the account of the session', async () => {
		const call = await start([mine], async () => ({ id: 'remy' }));

		const response = await call('/v1/mine');

		expect(await response.json()).toEqual({ id: 'remy' });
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

	it('keeps its code and message when it is meant for the caller', async () => {
		const call = await start([
			failing(new HttpError('not_found', 'No such item.')),
		]);

		const response = await call('/v1/fail', { method: 'POST' });

		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({
			error: { code: 'not_found', message: 'No such item.' },
		});
	});

	it('is logged and hidden when nobody expected it', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const error = new Error('password=hunter2');
		const call = await start([failing(error)]);

		const response = await call('/v1/fail', { method: 'POST' });

		expect(response.status).toBe(500);
		expect(await response.text()).not.toContain('hunter2');
		expect(log).toHaveBeenCalledWith(error);
	});

	it('is ours when a failure on our side has a status', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const error = Object.assign(new Error('No such file'), { status: 404 });
		const call = await start([failing(error)]);

		const response = await call('/v1/fail', { method: 'POST' });

		expect(response.status).toBe(500);
		expect(log).toHaveBeenCalledWith(error);
	});

	it('is the caller’s when the address is malformed', async () => {
		const call = await start([
			{
				method: 'get',
				path: '/items/:id',
				access: 'public',
				handle: () => {},
			},
		]);

		const response = await call('/v1/items/%zz');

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
		const call = await start([failing(new Error('not reached'))]);

		const response = await call('/v1/fail', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body,
		});

		const text = await response.text();
		expect(response.status).toBe(status);
		expect(JSON.parse(text)).toMatchObject({ error: { code } });
		expect(text).not.toContain('secret');
	});
});
