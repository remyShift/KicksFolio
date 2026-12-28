import type { SupabaseClient } from '@supabase/supabase-js';

import type { Item, ItemStatus, Photo } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import { type ReadPicture, upload } from './supabase-pictures';
import {
	findOrCreateReference,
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

const ID_BY_STATUS: Record<ItemStatus, number> = {
	rocking: 1,
	selling: 2,
	stocking: 3,
};

const ITEM_COLUMNS = `*, sneakers (${SNEAKER_COLUMNS})`;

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

export function createSupabaseItems(
	supabase: SupabaseClient,
	readPicture: ReadPicture
): ItemRepository {
	async function savePhotos(folder: string, photos: string[]) {
		const now = Date.now();
		return Promise.all(
			photos.map(async (photo, index) =>
				upload(supabase, {
					bucket: 'sneakers',
					path: `${folder}/${now}-${index}.jpg`,
					content: await readPicture(photo),
				})
			)
		);
	}

	async function remove(accountId: string, itemId: string) {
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
			await photos.remove(files.map(({ name }) => `${folder}/${name}`));
		}
	}

	return {
		async ownedBy(accountId) {
			const { data, error } = await supabase
				.from('collections')
				.select(ITEM_COLUMNS)
				.eq('user_id', accountId)
				.order('created_at', { ascending: false })
				.overrideTypes<CollectionRow[], { merge: false }>();

			if (error) throw error;
			return data.map(toItem);
		},

		async add(accountId, { photos, details, ...item }) {
			const { data: created, error } = await supabase
				.from('collections')
				.insert({
					user_id: accountId,
					sneaker_id: await findOrCreateReference(
						supabase,
						readPicture,
						details.reference
					),
					size_eu: details.size.EU,
					size_us: details.size.US,
					condition: item.condition,
					status_id: ID_BY_STATUS[item.status],
					price_paid: item.pricePaid,
					estimated_value: item.estimatedValue,
					og_box: details.hasOriginalBox,
					ds: details.isDeadstock,
					images: [],
				})
				.select('id')
				.single();

			if (error) throw error;

			try {
				// Their folder has the id of the item, so it comes first.
				const { data, error: photosError } = await supabase
					.from('collections')
					.update({
						images: await savePhotos(
							`${accountId}/${created.id}`,
							photos
						),
					})
					.eq('id', created.id)
					.select(ITEM_COLUMNS)
					.single<CollectionRow>();

				if (photosError) throw photosError;
				return toItem(data);
			} catch (photosError) {
				// The first failure is the one to tell.
				await remove(accountId, created.id).catch(() => {});
				throw photosError;
			}
		},

		remove,
	};
}
