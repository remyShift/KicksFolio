import type { SupabaseClient } from '@supabase/supabase-js';

import type { Item, ItemStatus, Photo, SneakerDetails } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import type { ReadPicture } from './read-picture';
import { upload } from './supabase-pictures';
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

function toColumns(
	item: Pick<Item, 'condition' | 'status' | 'pricePaid' | 'estimatedValue'>,
	details: Omit<SneakerDetails, 'reference'>
) {
	return {
		size_eu: details.size.EU,
		size_us: details.size.US,
		condition: item.condition,
		status_id: ID_BY_STATUS[item.status],
		price_paid: item.pricePaid,
		estimated_value: item.estimatedValue,
		og_box: details.hasOriginalBox,
		ds: details.isDeadstock,
	};
}

export function createSupabaseItems(
	supabase: SupabaseClient,
	readPicture: ReadPicture
): ItemRepository {
	async function savePhotos(folder: string, photos: (Photo | string)[]) {
		const now = Date.now();
		const saving = photos.map(async (photo, index) =>
			typeof photo === 'string'
				? upload(supabase, {
						bucket: 'sneakers',
						path: `${folder}/${now}-${index}.jpg`,
						content: await readPicture(photo),
					})
				: { id: photo.id, uri: photo.url }
		);
		// A failure waits for the others, so that a clean-up finds them all.
		await Promise.allSettled(saving);
		return Promise.all(saving);
	}

	/** Empties a folder, except for these addresses. A failure only leaves files behind. */
	async function removePhotos(folder: string, kept: string[] = []) {
		const bucket = supabase.storage.from('sneakers');
		const { data: files } = await bucket.list(folder);
		const paths = (files ?? [])
			.map(({ name }) => `${folder}/${name}`)
			.filter(
				(path) => !kept.some((url) => url.includes(encodeURI(path)))
			);
		if (paths.length > 0) await bucket.remove(paths);
	}

	async function remove(accountId: string, itemId: string) {
		const { error } = await supabase
			.from('collections')
			.delete()
			.eq('id', itemId)
			.eq('user_id', accountId);

		if (error) throw error;

		// The item is gone: failing here would tell the owner otherwise.
		await removePhotos(`${accountId}/${itemId}`);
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
					...toColumns(item, details),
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

		async save(accountId, { id, photos, details, ...item }) {
			const { reference } = details;
			const folder = `${accountId}/${id}`;
			const sneakerId =
				'id' in reference
					? reference.id
					: await findOrCreateReference(
							supabase,
							readPicture,
							reference
						);
			const images = await savePhotos(folder, photos);

			const { data, error } = await supabase
				.from('collections')
				.update({
					sneaker_id: sneakerId,
					...toColumns(item, details),
					images,
				})
				.eq('id', id)
				.eq('user_id', accountId)
				.select(ITEM_COLUMNS)
				.single<CollectionRow>();

			if (error) throw error;

			await removePhotos(
				folder,
				images.map(({ uri }) => uri)
			);
			return toItem(data);
		},

		remove,
	};
}
