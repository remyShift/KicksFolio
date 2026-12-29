import type { Photo } from '@/modules/collection/domain/item';

import { type Files, forgetFiles } from '../../../../kernel/files';
import { DAYS_TO_USE_A_PHOTO, type Photos } from '../../domain/photos';

/** Keeps a picture that no item has yet. */
export function receivePhoto({
	photos,
	files,
}: {
	photos: Photos;
	files: Files;
}) {
	return async (
		ownerId: string,
		{ content, extension }: { content: Buffer; extension: string }
	): Promise<Photo> => {
		await forgetFiles(
			files,
			await photos.removeUnused(ownerId, DAYS_TO_USE_A_PHOTO)
		);

		const id = crypto.randomUUID();
		const path = `photos/${id}.${extension}`;
		// First: a photo without its file gets cleaned up, a file that nobody knows never does.
		await photos.add(ownerId, { id, path });
		await files.save(path, content);
		return { id, url: files.urlOf(path) };
	};
}
