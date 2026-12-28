import { afterEach, describe, expect, it, vi } from 'vitest';

import { createBlobFiles } from './files';

afterEach(() => {
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

/** What Vercel gives to the server while it runs, without its signature. */
const claims = { exp: Math.floor(Date.now() / 1000) + 3600 };
const TOKEN = `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
const URL_OF_STORE = 'https://store123.public.blob.vercel-storage.com';

function setup() {
	const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
		Response.json({ url: `${URL_OF_STORE}/photos/1.jpg` })
	);
	vi.stubGlobal('fetch', fetch);
	vi.stubEnv('VERCEL_OIDC_TOKEN', TOKEN);
	return { files: createBlobFiles(URL_OF_STORE, 'store_store123'), fetch };
}

describe('Vercel Blob files', () => {
	it('gives the public address of a file', () => {
		expect(setup().files.urlOf('sneakers/samba og.png')).toBe(
			`${URL_OF_STORE}/sneakers/samba%20og.png`
		);
	});

	it('saves a file under the path it was given', async () => {
		const { files, fetch } = setup();

		await files.save('photos/1.jpg', Buffer.from('picture'));

		const [url, init] = fetch.mock.calls[0]!;
		const headers = new Headers(init.headers);
		expect(init.method).toBe('PUT');
		expect(new URL(url).searchParams.get('pathname')).toBe('photos/1.jpg');
		expect(headers.get('authorization')).toBe(`Bearer ${TOKEN}`);
		expect(headers.get('x-vercel-blob-store-id')).toBe('store123');
		expect(headers.get('x-vercel-blob-access')).toBe('public');
		// It would no longer be where the database says.
		expect(headers.get('x-add-random-suffix')).not.toBe('1');
	});

	it('gives the real type of a file when its name lies', async () => {
		const { files, fetch } = setup();

		await files.save('old/1.jpg', Buffer.from('RIFF'), 'image/webp');

		const headers = new Headers(fetch.mock.calls[0]![1].headers);
		expect(headers.get('x-content-type')).toBe('image/webp');
	});

	it('removes files, and sends nothing when there is none', async () => {
		const { files, fetch } = setup();

		await files.remove([]);
		expect(fetch).not.toHaveBeenCalled();

		await files.remove(['photos/1.jpg', 'photos/2.jpg']);
		expect(JSON.parse(String(fetch.mock.calls[0]![1].body))).toEqual({
			urls: ['photos/1.jpg', 'photos/2.jpg'],
		});
	});
});
