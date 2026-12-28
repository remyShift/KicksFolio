import type { SupabaseClient } from '@supabase/supabase-js';

import {
	keepShared,
	type SharedItem,
	type ShareFilters,
} from '../domain/shared-collection';
import type { SharedCollections } from '../domain/shared-collections';

type ItemRow = {
	id: string;
	sneaker_id: string;
	model: string | null;
	sku: string | null;
	gender: string | null;
	description: string | null;
	image: { uri?: string } | null;
	brand: { id: number; name: string } | null;
	size_eu: number | null;
	size_us: number | null;
	condition: number | null;
	status_id: number | null;
	images: string[] | null;
	estimated_value: number | null;
	og_box: boolean | null;
	ds: boolean | null;
};

/** The format of the links already sent. */
type FilterColumns = {
	brands?: string[];
	sizes?: string[];
	conditions?: string[];
	statuses?: number[];
};

type LinkRow = {
	user_data: {
		id: string;
		username: string;
		profile_picture: string | null;
		instagram_username: string | null;
		social_media_visibility: boolean | null;
	};
	sneakers_data: ItemRow[] | null;
	filters: FilterColumns | null;
};

const STATUS_BY_ID: Record<number, SharedItem['status']> = {
	1: 'rocking',
	2: 'selling',
	3: 'stocking',
};

const ID_BY_STATUS: Record<SharedItem['status'], number> = {
	rocking: 1,
	selling: 2,
	stocking: 3,
};

const toStatus = (id: number | null) => STATUS_BY_ID[id ?? 1] ?? 'rocking';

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

function toItem(row: ItemRow): SharedItem {
	return {
		id: row.id,
		condition: row.condition ?? 0,
		status: toStatus(row.status_id),
		photos: (row.images ?? []).filter(Boolean).map(toPhoto),
		estimatedValue: row.estimated_value || null,
		details: {
			reference: {
				id: row.sneaker_id,
				brand: row.brand,
				model: row.model ?? '',
				sku: row.sku || null,
				gender:
					row.gender === 'men' || row.gender === 'women'
						? row.gender
						: null,
				description: row.description || null,
				imageUrl: row.image?.uri || null,
			},
			size: { EU: row.size_eu ?? 0, US: row.size_us ?? 0 },
			hasOriginalBox: row.og_box ?? false,
			isDeadstock: row.ds ?? false,
		},
	};
}

const toFilters = (filters: FilterColumns | null): ShareFilters => ({
	brands: filters?.brands ?? [],
	sizes: (filters?.sizes ?? []).map(Number),
	conditions: (filters?.conditions ?? []).map(Number),
	statuses: (filters?.statuses ?? []).map((id) => toStatus(Number(id))),
});

const toColumns = (filters: ShareFilters): Required<FilterColumns> => ({
	brands: filters.brands,
	sizes: filters.sizes.map(String),
	conditions: filters.conditions.map(String),
	statuses: filters.statuses.map((status) => ID_BY_STATUS[status]),
});

const randomText = () => Math.random().toString(36).substring(2, 15);

export function createSupabaseSharedCollections(
	supabase: SupabaseClient
): SharedCollections {
	return {
		async share(accountId, filters) {
			const token = randomText() + randomText();
			const { error } = await supabase.from('shared_collections').insert({
				user_id: accountId,
				share_token: token,
				filters: toColumns(filters),
				is_active: true,
			});

			if (error) throw error;
			return `https://share.kicksfolio.com/shared.html?token=${token}`;
		},

		async open(token) {
			const { data, error } = await supabase
				.rpc('get_shared_collection', { token })
				.maybeSingle<LinkRow>();

			if (error) throw error;
			if (!data) return null;

			const { user_data: owner, sneakers_data, filters } = data;
			return {
				owner: {
					id: owner.id,
					username: owner.username,
					pictureUrl: owner.profile_picture || null,
					instagram: owner.social_media_visibility
						? owner.instagram_username || null
						: null,
				},
				items: keepShared(
					(sneakers_data ?? []).map(toItem),
					toFilters(filters)
				),
			};
		},
	};
}
