import type { SupabaseClient } from '@supabase/supabase-js';

import type { Collector, VisitedItem } from '../domain/collector';
import type { Collectors } from '../domain/collectors';
import { GLIMPSE_SIZE } from '../domain/feed';

type UserRow = {
	id: string;
	username: string;
	profile_picture: string | null;
	instagram_username: string | null;
	social_media_visibility: boolean | null;
};

type PicturesRow = {
	created_at: string;
	images: string[] | null;
	sneakers: { image: { uri?: string } | null };
};

type ItemRow = PicturesRow & {
	id: string;
	size_eu: number | null;
	size_us: number | null;
	condition: number | null;
	status_id: number | null;
	estimated_value: number | null;
	og_box: boolean | null;
	ds: boolean | null;
	sneakers: {
		id: string;
		model: string | null;
		sku: string | null;
		gender: string | null;
		description: string | null;
		brands: { id: number; name: string } | null;
	};
};

const PAGE_SIZE = 20;

const USER_COLUMNS =
	'id, username, profile_picture, instagram_username, social_media_visibility';

const STATUS_BY_ID: Record<number, VisitedItem['status']> = {
	1: 'rocking',
	2: 'selling',
	3: 'stocking',
};

/** A photo is stored as JSON, or as a bare address in the oldest rows. */
function toPhoto(image: string, index: number) {
	const id = `personal-${index}`;
	try {
		const photo = JSON.parse(image);
		return { id: photo.id || id, url: photo.uri || photo.url || image };
	} catch {
		return { id, url: image };
	}
}

const toPhotos = ({ images }: PicturesRow) =>
	(images ?? []).filter(Boolean).map(toPhoto);

const toItem = (row: ItemRow): VisitedItem => ({
	id: row.id,
	addedAt: row.created_at,
	condition: row.condition ?? 0,
	status: STATUS_BY_ID[row.status_id ?? 1] ?? 'rocking',
	photos: toPhotos(row),
	estimatedValue: row.estimated_value || null,
	details: {
		reference: {
			id: row.sneakers.id,
			brand: row.sneakers.brands,
			model: row.sneakers.model ?? '',
			sku: row.sneakers.sku || null,
			gender:
				row.sneakers.gender === 'men' || row.sneakers.gender === 'women'
					? row.sneakers.gender
					: null,
			description: row.sneakers.description || null,
			imageUrl: row.sneakers.image?.uri || null,
		},
		size: { EU: row.size_eu ?? 0, US: row.size_us ?? 0 },
		hasOriginalBox: row.og_box ?? false,
		isDeadstock: row.ds ?? false,
	},
});

export function createSupabaseCollectors(supabase: SupabaseClient): Collectors {
	async function countFollows(follow: {
		follower_id?: string;
		following_id?: string;
	}): Promise<number> {
		const { count, error } = await supabase
			.from('followers')
			.select('*', { count: 'exact', head: true })
			.match(follow);

		if (error) throw error;
		return count ?? 0;
	}

	async function toCollector(
		user: UserRow,
		accountId: string
	): Promise<Collector> {
		const [followers, following, mine] = await Promise.all([
			countFollows({ following_id: user.id }),
			countFollows({ follower_id: user.id }),
			countFollows({ follower_id: accountId, following_id: user.id }),
		]);
		return {
			id: user.id,
			username: user.username,
			pictureUrl: user.profile_picture || null,
			instagram: user.social_media_visibility
				? user.instagram_username || null
				: null,
			followers,
			following,
			isFollowed: mine > 0,
		};
	}

	async function glimpseOf(collectorId: string) {
		const { data, count, error } = await supabase
			.from('collections')
			.select('created_at, images, sneakers (image)', { count: 'exact' })
			.eq('user_id', collectorId)
			.order('created_at', { ascending: false })
			.limit(GLIMPSE_SIZE)
			.overrideTypes<PicturesRow[], { merge: false }>();

		if (error) throw error;
		return {
			itemCount: count ?? data.length,
			latestItemAt: data[0]?.created_at ?? null,
			latestPictureUrls: data.map(
				(row) =>
					row.sneakers.image?.uri || toPhotos(row)[0]?.url || null
			),
		};
	}

	return {
		async search(accountId, text, page) {
			const start = page * PAGE_SIZE;
			// Typed as such, a wildcard is a plain character.
			const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
			const { data: users, error } = await supabase
				.from('users')
				.select(USER_COLUMNS)
				.ilike('username', pattern)
				.neq('id', accountId)
				.order('username')
				// One more than a page, to know whether another follows.
				.range(start, start + PAGE_SIZE)
				.overrideTypes<UserRow[], { merge: false }>();

			if (error) throw error;
			return {
				collectors: await Promise.all(
					users
						.slice(0, PAGE_SIZE)
						.map((user) => toCollector(user, accountId))
				),
				hasMore: users.length > PAGE_SIZE,
			};
		},

		async find(accountId, collectorId) {
			const { data: user, error } = await supabase
				.from('users')
				.select(USER_COLUMNS)
				.eq('id', collectorId)
				.maybeSingle<UserRow>();

			if (error) throw error;
			return user && toCollector(user, accountId);
		},

		async itemsOf(collectorId) {
			const { data, error } = await supabase
				.from('collections')
				.select(
					'id, created_at, size_eu, size_us, condition, status_id, images, estimated_value, og_box, ds, sneakers (id, model, sku, gender, description, image, brands (id, name))'
				)
				.eq('user_id', collectorId)
				.order('created_at', { ascending: false })
				.overrideTypes<ItemRow[], { merge: false }>();

			if (error) throw error;
			return data.map(toItem);
		},

		async followedBy(accountId) {
			const { data: follows, error } = await supabase
				.from('followers')
				.select('following_id')
				.eq('follower_id', accountId);

			if (error) throw error;
			if (follows.length === 0) return [];

			const { data: users, error: usersError } = await supabase
				.from('users')
				.select('id, username, profile_picture')
				.in(
					'id',
					follows.map(({ following_id }) => following_id)
				);

			if (usersError) throw usersError;
			return Promise.all(
				users.map(async ({ id, username, profile_picture }) => ({
					id,
					username,
					pictureUrl: profile_picture || null,
					...(await glimpseOf(id)),
				}))
			);
		},

		async follow(accountId, collectorId) {
			const { error } = await supabase
				.from('followers')
				.insert({ follower_id: accountId, following_id: collectorId });

			if (error) throw error;
		},

		async unfollow(accountId, collectorId) {
			const { error } = await supabase
				.from('followers')
				.delete()
				.eq('follower_id', accountId)
				.eq('following_id', collectorId);

			if (error) throw error;
		},
	};
}
