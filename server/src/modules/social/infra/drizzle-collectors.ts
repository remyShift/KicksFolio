import { and, asc, eq, ilike, lte, ne, type SQL, sql } from 'drizzle-orm';

import type { Collector } from '@/modules/social/domain/collector';
import { GLIMPSE_SIZE } from '@/modules/social/domain/feed';

import type { Database } from '../../../database/database';
import type { Files } from '../../../kernel/files';
import { readPublicProfile } from '../../account/infra/rows';
import { profiles } from '../../account/infra/schema';
import { products } from '../../catalog/infra/schema';
import {
	collectionItems,
	itemPhotos,
	sneakerItemDetails,
} from '../../collection/infra/schema';
import type { Collectors } from '../domain/collectors';
import { follows } from './schema';

const PAGE_SIZE = 20;

/** Profiles, as this account sees them, by username. */
function selectCollectors(
	database: Database,
	accountId: string,
	condition: SQL | undefined
) {
	return database
		.select({
			profile: profiles,
			followers: database.$count(
				follows,
				eq(follows.followedId, profiles.userId)
			),
			following: database.$count(
				follows,
				eq(follows.followerId, profiles.userId)
			),
			mine: database.$count(
				follows,
				and(
					eq(follows.followedId, profiles.userId),
					eq(follows.followerId, accountId)
				)
			),
		})
		.from(profiles)
		.where(condition)
		.orderBy(asc(sql`lower(${profiles.username})`));
}

type Row = Awaited<ReturnType<typeof selectCollectors>>[number];

const toCollector = (
	{ profile, followers, following, mine }: Row,
	files: Files
): Collector => ({
	...readPublicProfile(profile, files),
	followers,
	following,
	isFollowed: mine > 0,
});

export function createDrizzleCollectors({
	database,
	files,
}: {
	database: Database;
	files: Files;
}): Collectors {
	return {
		async find(accountId, collectorId) {
			const [row] = await selectCollectors(
				database,
				accountId,
				eq(profiles.userId, collectorId)
			);
			return row ? toCollector(row, files) : null;
		},

		async search(accountId, { text, page }) {
			// Typed as such, a wildcard is a plain character.
			const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
			const rows = await selectCollectors(
				database,
				accountId,
				and(
					ilike(profiles.username, pattern),
					ne(profiles.userId, accountId)
				)
			)
				// One more than a page, to know whether another follows.
				.limit(PAGE_SIZE + 1)
				.offset(page * PAGE_SIZE);

			return {
				collectors: rows
					.slice(0, PAGE_SIZE)
					.map((row) => toCollector(row, files)),
				hasMore: rows.length > PAGE_SIZE,
			};
		},

		async followedBy(accountId) {
			const followed = await database
				.select({ profile: profiles })
				.from(follows)
				.innerJoin(profiles, eq(profiles.userId, follows.followedId))
				.where(eq(follows.followerId, accountId))
				.orderBy(asc(sql`lower(${profiles.username})`));

			const ranked = database.$with('ranked').as(
				database
					.select({
						id: collectionItems.id,
						ownerId: collectionItems.ownerId,
						productId: collectionItems.productId,
						addedAt: collectionItems.addedAt,
						rank: sql<number>`row_number() over (partition by ${collectionItems.ownerId}
					order by ${collectionItems.addedAt} desc, ${collectionItems.id})`
							.mapWith(Number)
							.as('rank'),
						total: sql<number>`count(*) over (partition by ${collectionItems.ownerId})`
							.mapWith(Number)
							.as('total'),
					})
					.from(collectionItems)
					// Nobody but their owner knows that they have clothes.
					.innerJoin(
						sneakerItemDetails,
						eq(sneakerItemDetails.itemId, collectionItems.id)
					)
					.innerJoin(
						follows,
						eq(follows.followedId, collectionItems.ownerId)
					)
					.where(eq(follows.followerId, accountId))
			);
			const latest = await database
				.with(ranked)
				.select({
					ownerId: ranked.ownerId,
					addedAt: ranked.addedAt,
					total: ranked.total,
					imagePath: products.imagePath,
					imageUrl: products.imageUrl,
					photoPath: itemPhotos.path,
				})
				.from(ranked)
				.innerJoin(products, eq(products.id, ranked.productId))
				.leftJoin(
					itemPhotos,
					and(
						eq(itemPhotos.itemId, ranked.id),
						eq(itemPhotos.position, 0)
					)
				)
				.where(lte(ranked.rank, GLIMPSE_SIZE))
				.orderBy(asc(ranked.rank));
			const latestByOwner = Map.groupBy(latest, ({ ownerId }) => ownerId);

			return followed.map(({ profile }) => {
				const { id, username, pictureUrl } = readPublicProfile(
					profile,
					files
				);
				const items = latestByOwner.get(id) ?? [];
				return {
					id,
					username,
					pictureUrl,
					itemCount: items[0]?.total ?? 0,
					latestItemAt: items[0]?.addedAt.toISOString() ?? null,
					latestPictureUrls: items.map(
						({ imagePath, imageUrl, photoPath }) => {
							const path =
								imagePath ?? (imageUrl ? null : photoPath);
							return path ? files.urlOf(path) : imageUrl;
						}
					),
				};
			});
		},
	};
}
