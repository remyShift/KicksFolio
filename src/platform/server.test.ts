import { createServer } from './server';
import { UnreachableError } from './unreachable';

const realFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = realFetch;
});

function setup(response: Response, cookie: string | null = 'session=ada') {
	const fetch = jest.fn().mockResolvedValue(response);
	globalThis.fetch = fetch;
	const server = createServer({
		url: 'https://server.test',
		readCookie: () => cookie,
	});
	return { server, fetch };
}

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status });

describe('our server', () => {
	it('is called with the current session, and no other cookie', async () => {
		const { server, fetch } = setup(json([1]));

		expect(await server.call('GET', '/v1/wishes')).toEqual([1]);
		expect(fetch).toHaveBeenCalledWith('https://server.test/v1/wishes', {
			method: 'GET',
			headers: { cookie: 'session=ada' },
			credentials: 'omit',
		});
	});

	it('receives JSON, or the bytes of a file', async () => {
		const { server, fetch } = setup(new Response(null, { status: 204 }));
		const picture = new ArrayBuffer(3);

		await server.call('POST', '/v1/items', { condition: 9 });
		await server.call('POST', '/v1/photos', picture);

		expect(fetch.mock.calls[0][1]).toMatchObject({
			headers: { 'content-type': 'application/json' },
			body: '{"condition":9}',
		});
		expect(fetch.mock.calls[1][1]).toMatchObject({
			headers: { 'content-type': 'application/octet-stream' },
			body: picture,
		});
	});

	it('is called without a cookie when nobody is signed in', async () => {
		const { server, fetch } = setup(json([]), null);

		await server.call('GET', '/v1/wishes');

		expect(fetch.mock.calls[0][1].headers).toEqual({});
	});

	it('gives an answer as it is, with the headers it was asked with', async () => {
		const answer = json({ code: 'NOPE' }, 401);
		const { server, fetch } = setup(answer);

		expect(
			await server.send('POST', '/other', {
				body: {},
				headers: { from: 'app' },
			})
		).toBe(answer);
		expect(fetch).toHaveBeenCalledWith(
			'https://server.test/other',
			expect.objectContaining({
				headers: {
					cookie: 'session=ada',
					from: 'app',
					'content-type': 'application/json',
				},
			})
		);
	});

	it('opens a session apart until it is kept', async () => {
		const saveCookie = jest.fn();
		const { server: apart, keep } = createServer({
			url: 'https://server.test',
			readCookie: () => null,
			saveCookie,
		}).apart();

		keep();
		apart.changeSession('session=ada');
		expect(saveCookie).not.toHaveBeenCalled();

		keep();
		expect(saveCookie.mock.calls).toEqual([['session=ada']]);
	});

	it('forgets a session that is over, unless another one opened since', async () => {
		let cookie = 'session=ada';
		const saveCookie = jest.fn();
		const server = createServer({
			url: 'https://server.test',
			readCookie: () => cookie,
			saveCookie,
		});
		const over = () =>
			json({ error: { code: 'unauthenticated', message: '' } }, 401);

		globalThis.fetch = jest.fn(async () => over());
		await expect(server.call('GET', '/v1/wishes')).rejects.toThrow();
		expect(saveCookie.mock.calls).toEqual([[null]]);

		saveCookie.mockClear();
		globalThis.fetch = jest.fn(async () => {
			cookie = 'session=bob';
			return over();
		});
		await expect(server.call('GET', '/v1/wishes')).rejects.toThrow();
		expect(saveCookie).not.toHaveBeenCalled();
	});

	it('can answer nothing', async () => {
		const { server } = setup(new Response(null, { status: 204 }));

		expect(await server.call('PUT', '/v1/wishes/1')).toBeUndefined();
	});

	it('says when it cannot be reached', async () => {
		const { server, fetch } = setup(json([]));
		fetch.mockRejectedValue(new TypeError('Network request failed'));

		await expect(server.call('GET', '/v1/wishes')).rejects.toThrow(
			UnreachableError
		);
	});

	it('fails with its own error', async () => {
		const { server } = setup(
			json({ error: { code: 'not_found', message: 'No such.' } }, 404)
		);

		await expect(server.call('PUT', '/v1/wishes/1')).rejects.toMatchObject({
			code: 'not_found',
			message: 'No such.',
		});
	});

	it.each([
		['a page', '<html>Bad gateway</html>'],
		['another shape', '{"message":"down"}'],
	])('fails when something else answers with %s', async (_, body) => {
		const { server } = setup(new Response(body, { status: 502 }));

		await expect(server.call('GET', '/v1/wishes')).rejects.toMatchObject({
			code: 'unknown',
			message: 'Status 502',
		});
	});
});
