import { afterEach, describe, expect, it, vi } from 'vitest';

import { createBlobFiles } from './files';

afterEach(() => {
	vi.unstubAllGlobals();
});

const TOKEN = 'vercel_blob_rw_store123_secret';
const URL_OF_STORE = 'https://store123.public.blob.vercel-storage.com';

function setup() {
	const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
		Response.json({ url: `${URL_OF_STORE}/photos/1.jpg` })
	);
	vi.stubGlobal('fetch', fetch);
	return { files: createBlobFiles(URL_OF_STORE, TOKEN), fetch };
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
		expect(headers.get('x-vercel-blob-access')).toBe('public');
		// It would no longer be where the database says.
		expect(headers.get('x-add-random-suffix')).not.toBe('1');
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
