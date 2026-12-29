import { type Files, forgetFiles } from '../../../../kernel/files';
import type { Profiles } from '../../domain/profiles';

/** Null removes the picture. Gives the address of the new one. */
export function changePicture({
	profiles,
	files,
}: {
	profiles: Pick<Profiles, 'changePicture'>;
	files: Files;
}) {
	async function replaceWith(accountId: string, path: string | null) {
		const previous = await profiles.changePicture(accountId, path);
		if (previous) await forgetFiles(files, [previous]);
	}

	return async (
		accountId: string,
		picture: { content: Buffer; extension: string } | null
	): Promise<string | null> => {
		if (!picture) {
			await replaceWith(accountId, null);
			return null;
		}
		// A new name each time: the phones keep the old picture under the old one.
		const path = `profiles/${crypto.randomUUID()}.${picture.extension}`;
		await files.save(path, picture.content);
		try {
			await replaceWith(accountId, path);
		} catch (error) {
			await forgetFiles(files, [path]);
			throw error;
		}
		return files.urlOf(path);
	};
}
