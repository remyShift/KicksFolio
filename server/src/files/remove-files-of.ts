import { eq } from 'drizzle-orm';

import type { Database } from '../database/database';
import { itemPhotos, profiles } from '../database/schema';
import type { Files } from '../kernel/files';

/** Before an account is deleted. A failure stops the deletion: nobody could find these files later. */
export async function removeFilesOf(
	{ database, files }: { database: Database; files: Files },
	accountId: string
) {
	const photos = await database
		.select({ path: itemPhotos.path })
		.from(itemPhotos)
		.where(eq(itemPhotos.ownerId, accountId));
	const pictures = await database
		.select({ path: profiles.picturePath })
		.from(profiles)
		.where(eq(profiles.userId, accountId));
	await files.remove(
		[...photos, ...pictures].flatMap(({ path }) => path ?? [])
	);
}
