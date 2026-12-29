import { and, eq, inArray, isNull, lt, sql } from 'drizzle-orm';

import type { Database, Transaction } from '../../../database/database';
import type { Photos } from '../domain/photos';
import { itemPhotos } from './schema';

export function createDrizzlePhotos(database: Database | Transaction): Photos {
	return {
		async add(ownerId, photo) {
			await database.insert(itemPhotos).values({ ...photo, ownerId });
		},

		detachAll: (itemId) =>
			database
				.update(itemPhotos)
				.set({ itemId: null, position: null })
				.where(eq(itemPhotos.itemId, itemId))
				.returning({ id: itemPhotos.id, path: itemPhotos.path }),

		async attach(ownerId, itemId, ids) {
			if (ids.length === 0) return 0;
			const inOrder = sql.join(
				ids.map((id) => sql`${id}::uuid`),
				sql`, `
			);
			const attached = await database
				.update(itemPhotos)
				.set({
					itemId,
					position: sql`array_position(array[${inOrder}], ${itemPhotos.id}) - 1`,
				})
				.where(
					and(
						inArray(itemPhotos.id, ids),
						eq(itemPhotos.ownerId, ownerId),
						isNull(itemPhotos.itemId)
					)
				)
				.returning({ id: itemPhotos.id });
			return attached.length;
		},

		async remove(ids) {
			if (ids.length === 0) return;
			await database
				.delete(itemPhotos)
				.where(inArray(itemPhotos.id, ids));
		},

		async pathsOf(ownerId) {
			const photos = await database
				.select({ path: itemPhotos.path })
				.from(itemPhotos)
				.where(eq(itemPhotos.ownerId, ownerId));
			return photos.map(({ path }) => path);
		},

		async removeUnused(ownerId, days) {
			const removed = await database
				.delete(itemPhotos)
				.where(
					and(
						eq(itemPhotos.ownerId, ownerId),
						isNull(itemPhotos.itemId),
						lt(
							itemPhotos.receivedAt,
							sql`now() - make_interval(days => ${days}::int)`
						)
					)
				)
				.returning({ path: itemPhotos.path });
			return removed.map(({ path }) => path);
		},
	};
}
