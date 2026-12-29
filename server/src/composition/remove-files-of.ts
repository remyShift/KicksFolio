import type { Database } from '../database/database';
import type { Files } from '../kernel/files';
import { removeFilesOf } from '../modules/account';
import { createDrizzleProfiles } from '../modules/account/infra/drizzle-profiles';
import { createDrizzlePhotos } from '../modules/collection/infra/drizzle-photos';

/** The photos and the picture of an account. A context that keeps another kind of file adds it here. */
export function createRemoveFilesOf(dependencies: {
	database: Database;
	files: Files;
}) {
	const profiles = createDrizzleProfiles(dependencies);
	const photos = createDrizzlePhotos(dependencies.database);

	return removeFilesOf({
		files: dependencies.files,
		pathsOf: [
			photos.pathsOf,
			async (accountId) => {
				const picture = await profiles.pictureOf(accountId);
				return picture ? [picture] : [];
			},
		],
	});
}
