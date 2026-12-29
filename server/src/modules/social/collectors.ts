import { and, asc, eq, ilike, lte, ne, type SQL, sql } from 'drizzle-orm';

import type { Collector } from '@/modules/social/domain/collector';
import type { CollectorPage } from '@/modules/social/domain/collector-search';
import {
	type FollowedCollector,
	GLIMPSE_SIZE,
} from '@/modules/social/domain/feed';

import type { Database } from '../../database/database';
import type { Files } from '../../kernel/files';
import { toPublicProfile } from '../account/profile';
import { profiles } from '../account/schema';
import { products } from '../catalog/infra/schema';
import { collectionItems, itemPhotos } from '../collection/infra/schema';
import { follows } from './infra/schema';

const PAGE_SIZE = 20;

type Dependencies = { database: Database; files: Files };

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
	...toPublicProfile(profile, files),
	followers,
	following,
	isFollowed: mine > 0,
});

export async function findCollector(
	{ database, files }: Dependencies,
	accountId: string,
	collectorId: string
): Promise<Collector | null> {
	const [row] = await selectCollectors(
		database,
		accountId,
		eq(profiles.userId, collectorId)
	);
	return row ? toCollector(row, files) : null;
}

export async function searchCollectors(
	{ database, files }: Dependencies,
	accountId: string,
	{ text, page }: { text: string; page: number }
): Promise<CollectorPage> {
	// Typed as such, a wildcard is a plain character.
	const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
	const rows = await selectCollectors(
		database,
		accountId,
		and(ilike(profiles.username, pattern), ne(profiles.userId, accountId))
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
}

/** Each one with their latest items only: a collection can be long. */
export async function readFollowed(
	{ database, files }: Dependencies,
	accountId: string
): Promise<FollowedCollector[]> {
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
			.innerJoin(follows, eq(follows.followedId, collectionItems.ownerId))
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
			and(eq(itemPhotos.itemId, ranked.id), eq(itemPhotos.position, 0))
		)
		.where(lte(ranked.rank, GLIMPSE_SIZE))
		.orderBy(asc(ranked.rank));
	const latestByOwner = Map.groupBy(latest, ({ ownerId }) => ownerId);

	return followed.map(({ profile }) => {
		const { id, username, pictureUrl } = toPublicProfile(profile, files);
		const items = latestByOwner.get(id) ?? [];
		return {
			id,
			username,
			pictureUrl,
			itemCount: items[0]?.total ?? 0,
			latestItemAt: items[0]?.addedAt.toISOString() ?? null,
			latestPictureUrls: items.map(
				({ imagePath, imageUrl, photoPath }) => {
					const path = imagePath ?? (imageUrl ? null : photoPath);
					return path ? files.urlOf(path) : imageUrl;
				}
			),
		};
	});
}
