import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type { Database } from '../src/database/database';
import { brands, itemPhotos, products, users } from '../src/database/schema';
import { createTestDatabase } from '../src/database/test-database';
import { createTestFiles, JPEG } from '../src/test-api';
import { importFiles } from './import-files';

const WEBP = Buffer.from('RIFF0000WEBPVP8 ');
const AVIF = Buffer.from('\0\0\0\x1cftypavif');

let folder: string;
let target: Database;
let files: ReturnType<typeof createTestFiles>;

beforeEach(async () => {
	folder = await mkdtemp(path.join(tmpdir(), 'old-files-'));
	target = await createTestDatabase();
	files = createTestFiles();
	vi.stubGlobal('fetch', async (url: string) => {
		const online = [...files.saved.keys()].map(files.urlOf);
		return new Response(null, { status: online.includes(url) ? 200 : 404 });
	});
	await target.insert(brands).values({ id: 90, name: 'Test' });
});

afterEach(async () => {
	vi.unstubAllGlobals();
	await rm(folder, { recursive: true });
});

const givenProduct = (imagePath: string | null) =>
	target.insert(products).values({ brandId: 90, model: 'Samba', imagePath });

async function givenFile(name: string, content: Buffer) {
	const file = path.join(folder, name);
	await mkdir(path.dirname(file), { recursive: true });
	await writeFile(file, content);
}

it('sends the pictures that the database names, with their real type', async () => {
	await givenProduct('reference/a.jpg');
	await givenProduct('reference/b.jpg');
	await givenProduct(null);
	const [owner] = await target
		.insert(users)
		.values({ name: 'Me', email: 'me@example.com' })
		.returning();
	await target
		.insert(itemPhotos)
		.values({ id: randomUUID(), ownerId: owner!.id, path: 'mine/c.jpg' });
	await givenFile('reference/a.jpg', JPEG);
	await givenFile('reference/b.jpg', WEBP);
	await givenFile('mine/c.jpg', AVIF);
	await givenFile('reference/unused.jpg', JPEG);
	const save = vi.spyOn(files, 'save');

	const imported = await importFiles(target, files, folder);

	expect(imported).toEqual({ pictures: 3, sent: 3 });
	expect(save.mock.calls).toEqual(
		expect.arrayContaining([
			['reference/a.jpg', JPEG, 'image/jpeg'],
			['reference/b.jpg', WEBP, 'image/webp'],
			['mine/c.jpg', AVIF, 'image/avif'],
		])
	);
});

it('does not send again what is already online', async () => {
	await givenProduct('reference/a.jpg');
	await givenProduct('reference/b.jpg');
	await givenFile('reference/b.jpg', JPEG);
	// Like a photo added in the new app, it is not in the backup.
	await files.save('reference/a.jpg', JPEG);

	expect(await importFiles(target, files, folder)).toEqual({
		pictures: 2,
		sent: 1,
	});
});

it('sends nothing when a picture is missing or is something else', async () => {
	await givenProduct('reference/a.jpg');
	await givenProduct('reference/gone.jpg');
	await givenProduct('reference/page.jpg');
	await givenFile('reference/a.jpg', JPEG);
	await givenFile('reference/page.jpg', Buffer.from('<html>'));

	await expect(importFiles(target, files, folder)).rejects.toThrow(
		'Missing, or not a picture: reference/gone.jpg, reference/page.jpg'
	);
	expect(files.saved.size).toBe(0);
});

it('stops at the first upload that fails', async () => {
	for (let n = 0; n < 20; n += 1) {
		await givenProduct(`reference/${n}.jpg`);
		await givenFile(`reference/${n}.jpg`, JPEG);
	}
	const save = vi.spyOn(files, 'save').mockRejectedValue(new Error('Full'));

	await expect(importFiles(target, files, folder)).rejects.toThrow('Full');
	expect(save.mock.calls.length).toBeLessThanOrEqual(5);
});
