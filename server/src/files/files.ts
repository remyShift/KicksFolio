import { del, put } from '@vercel/blob';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Where the pictures are kept. A path never changes content: a new picture gets a new path. */
export type Files = {
	/** The public address of a file. */
	urlOf(path: string): string;
	/** `type` is only for a file whose extension lies. */
	save(path: string, content: Buffer, type?: string): Promise<void>;
	/** Fine when a file is already gone. */
	remove(paths: string[]): Promise<void>;
};

/** Once nothing names them. A failure only leaves files behind, so the caller does not hear of it. */
export async function forgetFiles(files: Files, paths: string[]) {
	try {
		await files.remove(paths);
	} catch (error) {
		console.error(error);
	}
}

/** `url` has no slash at the end. */
function addressIn(url: string) {
	return (filePath: string) => `${url}/${encodeURI(filePath)}`;
}

/** Vercel identifies the server by itself: there is no key. */
export function createBlobFiles(url: string, storeId: string): Files {
	return {
		urlOf: addressIn(url),
		async save(filePath, content, type) {
			await put(filePath, content, {
				access: 'public',
				storeId,
				contentType: type,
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
