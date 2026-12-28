import { and, eq, inArray, isNull, lt, sql } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

import type { Database, Transaction } from '../../database/database';
import { type Files, forgetFiles } from '../../files/files';
import { receivePicture } from '../../http/picture';
import { BusinessError } from '../../kernel/business-error';
import { itemPhotos } from './infra/schema';

/** Keeps a picture that no item has yet. */
export async function receivePhoto(
	{ database, files }: { database: Database; files: Files },
	accountId: string,
	req: Request,
	res: Response
) {
	const { content, extension } = await receivePicture(req, res);

	await removeAbandoned(database, files, accountId);

	const id = randomUUID();
	const path = `photos/${id}.${extension}`;
	// The row first: a row without a file gets cleaned up, a file without a row never does.
	await database.insert(itemPhotos).values({ id, ownerId: accountId, path });
	await files.save(path, content);
	return { id, url: files.urlOf(path) };
}

/** Photos sent more than a day ago, for an item that was never saved. */
async function removeAbandoned(
	database: Database,
	files: Files,
	accountId: string
) {
	const abandoned = await database
		.delete(itemPhotos)
		.where(
			and(
				eq(itemPhotos.ownerId, accountId),
				isNull(itemPhotos.itemId),
				lt(itemPhotos.receivedAt, sql`now() - interval '1 day'`)
			)
		)
		.returning({ path: itemPhotos.path });
	await forgetFiles(
		files,
		abandoned.map(({ path }) => path)
	);
}

/**
 * Gives the item exactly these photos, in this order. Returns the ones it lost,
 * whose files are to remove once the transaction is over.
 */
export async function setPhotos(
	transaction: Transaction,
	{ accountId, itemId }: { accountId: string; itemId: string },
	photoIds: string[]
) {
	const previous = await transaction
		.update(itemPhotos)
		.set({ itemId: null, position: null })
		.where(eq(itemPhotos.itemId, itemId))
		.returning({ id: itemPhotos.id, path: itemPhotos.path });

	if (photoIds.length > 0) {
		const ids = sql.join(
			photoIds.map((id) => sql`${id}::uuid`),
			sql`, `
		);
		const attached = await transaction
			.update(itemPhotos)
			.set({
				itemId,
				position: sql`array_position(array[${ids}], ${itemPhotos.id}) - 1`,
			})
			.where(
				and(
					inArray(itemPhotos.id, photoIds),
					eq(itemPhotos.ownerId, accountId),
					// Not the photo of another item.
					isNull(itemPhotos.itemId)
				)
			)
			.returning({ id: itemPhotos.id });
		if (attached.length !== photoIds.length) {
			throw new BusinessError('invalid', 'Unknown photo.');
		}
	}

	const lost = previous.filter(({ id }) => !photoIds.includes(id));
	if (lost.length > 0) {
		await transaction.delete(itemPhotos).where(
			inArray(
				itemPhotos.id,
				lost.map(({ id }) => id)
			)
		);
	}
	return lost;
}
