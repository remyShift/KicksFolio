import { and, eq, inArray, isNull, lt, sql } from 'drizzle-orm';
import express, { type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';

import type { Database, Transaction } from '../../database/database';
import type { Files } from '../../files/files';
import { HttpError } from '../../http/errors';
import { itemPhotos } from './schema';

/** The app sends pictures of 1200 pixels at most, well under this. Vercel refuses more than 4.5 MB. */
const readBody = promisify(
	express.raw({ type: 'application/octet-stream', limit: '2mb' })
);

/** From the first bytes: the caller could say anything. */
function extensionOf(picture: Buffer) {
	const starts = (bytes: string, at = 0) =>
		picture.toString('latin1', at, at + bytes.length) === bytes;

	if (starts('\xff\xd8\xff')) return 'jpg';
	if (starts('\x89PNG\r\n\x1a\n')) return 'png';
	if (starts('RIFF') && starts('WEBP', 8)) return 'webp';
	return null;
}

/** Keeps a picture that no item has yet. */
export async function receivePhoto(
	{ database, files }: { database: Database; files: Files },
	accountId: string,
	req: Request,
	res: Response
) {
	await readBody(req, res);
	const extension = Buffer.isBuffer(req.body) && extensionOf(req.body);
	if (!extension) {
		throw new HttpError(
			'invalid_request',
			'Send a JPEG, PNG or WebP picture as application/octet-stream.'
		);
	}

	await removeAbandoned(database, files, accountId);

	const id = randomUUID();
	const path = `photos/${id}.${extension}`;
	// The row first: a row without a file gets cleaned up, a file without a row never does.
	await database.insert(itemPhotos).values({ id, ownerId: accountId, path });
	await files.save(path, req.body);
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
	await removeFiles(files, abandoned);
}

/** Once their rows are gone. A failure only leaves files behind, so the caller does not hear of it. */
export async function removeFiles(files: Files, photos: { path: string }[]) {
	try {
		await files.remove(photos.map(({ path }) => path));
	} catch (error) {
		console.error(error);
	}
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
			throw new HttpError('invalid_request', 'Unknown photo.');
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

/** Before an account is deleted. A failure stops the deletion: nobody could find these files later. */
export async function removePhotosOf(
	{ database, files }: { database: Database; files: Files },
	accountId: string
) {
	const photos = await database
		.select({ path: itemPhotos.path })
		.from(itemPhotos)
		.where(eq(itemPhotos.ownerId, accountId));
	await files.remove(photos.map(({ path }) => path));
}
