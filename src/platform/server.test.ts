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
			headers: { 'expo-origin': 'kicksfolio://', cookie: 'session=ada' },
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

		expect(fetch.mock.calls[0][1].headers).toEqual({
			'expo-origin': 'kicksfolio://',
		});
	});

	it('gives the cookie of a session it opens, and only this one', async () => {
		const saveCookie = jest.fn();
		const answerWith = (cookies: string) => {
			const answer = json({});
			answer.headers.set('set-cookie', cookies);
			globalThis.fetch = jest.fn().mockResolvedValue(answer);
		};
		const server = createServer({
			url: 'https://server.test',
			readCookie: () => null,
			saveCookie,
		});

		answerWith('other=1; Path=/');
		await server.call('GET', '/v1/wishes');
		expect(saveCookie).not.toHaveBeenCalled();

		answerWith(
			'other=1; Path=/, __Secure-better-auth.session_token=ada.signed%3D; Max-Age=604800; Secure'
		);
		await server.call('POST', '/api/auth/sign-in/email', {});
		expect(saveCookie).toHaveBeenCalledWith(
			'__Secure-better-auth.session_token=ada.signed%3D'
		);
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
