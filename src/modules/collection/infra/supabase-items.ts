import type { SupabaseClient } from '@supabase/supabase-js';

import type { Item, ItemStatus, Photo } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import {
	SNEAKER_COLUMNS,
	type SneakerRow,
	toReference,
} from './supabase-references';

type CollectionRow = {
	id: string;
	user_id: string;
	created_at: string;
	size_eu: number | null;
	size_us: number | null;
	condition: number | null;
	status_id: number | null;
	images: string[] | null;
	price_paid: number | null;
	estimated_value: number | null;
	og_box: boolean | null;
	ds: boolean | null;
	sneakers: SneakerRow;
};

const STATUS_BY_ID: Record<number, ItemStatus> = {
	1: 'rocking',
	2: 'selling',
	3: 'stocking',
};

/** A photo is stored as JSON, or as a bare address in the oldest rows. */
function toPhoto(image: string, index: number): Photo {
	const id = `personal-${index}`;
	try {
		const photo = JSON.parse(image);
		return { id: photo.id || id, url: photo.uri || photo.url || image };
	} catch {
		return { id, url: image };
	}
}

function toItem(row: CollectionRow): Item {
	return {
		id: row.id,
		ownerId: row.user_id,
		addedAt: row.created_at,
		condition: row.condition ?? 0,
		status: STATUS_BY_ID[row.status_id ?? 1] ?? 'rocking',
		photos: (row.images ?? []).filter(Boolean).map(toPhoto),
		pricePaid: row.price_paid || null,
		estimatedValue: row.estimated_value || null,
		details: {
			reference: toReference(row.sneakers),
			size: { EU: row.size_eu ?? 0, US: row.size_us ?? 0 },
			hasOriginalBox: row.og_box ?? false,
			isDeadstock: row.ds ?? false,
		},
	};
}

export function createSupabaseItems(supabase: SupabaseClient): ItemRepository {
	return {
		async ownedBy(accountId) {
			const { data, error } = await supabase
				.from('collections')
				.select(`*, sneakers (${SNEAKER_COLUMNS})`)
				.eq('user_id', accountId)
				.order('created_at', { ascending: false })
				.overrideTypes<CollectionRow[], { merge: false }>();

			if (error) throw error;
			return data.map(toItem);
		},

		async remove(accountId, itemId) {
			const { error } = await supabase
				.from('collections')
				.delete()
				.eq('id', itemId)
				.eq('user_id', accountId);

			if (error) throw error;

			// The item is gone: failing here would tell the owner otherwise.
			const photos = supabase.storage.from('sneakers');
			const folder = `${accountId}/${itemId}`;
			const { data: files } = await photos.list(folder);
			if (files && files.length > 0) {
				await photos.remove(
					files.map(({ name }) => `${folder}/${name}`)
				);
			}
		},
	};
}
