import { del, put } from '@vercel/blob';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Files } from '../kernel/files';

/** `url` has no slash at the end. */
function addressIn(url: string) {
	return (filePath: string) => `${url}/${encodeURI(filePath)}`;
}

/** Vercel identifies the server by itself: there is no key. */
export function createBlobFiles(url: string, storeId: string): Files {
	return {
		urlOf: addressIn(url),
		async save(filePath, content) {
			await put(filePath, content, {
				access: 'public',
				storeId,
			});
		},
		async remove(paths) {
			if (paths.length > 0) await del(paths, { storeId });
		},
	};
}

/** For tests and local development. */
export function createFolderFiles(url: string, folder: string): Files {
	return {
		urlOf: addressIn(url),
		async save(filePath, content) {
			const target = path.join(folder, filePath);
			await mkdir(path.dirname(target), { recursive: true });
			await writeFile(target, content);
		},
		async remove(paths) {
			await Promise.all(
				paths.map((filePath) =>
					rm(path.join(folder, filePath), { force: true })
				)
			);
		},
	};
}
