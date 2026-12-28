import type { Pool } from 'pg';
import { z } from 'zod';

import type { Database } from '../src/database/database';
import { brands, products, sneakerDetails } from '../src/database/schema';

type OldSneaker = {
	id: string;
	brand_id: number;
	model: string;
	description: string | null;
	sku: string | null;
	gender: 'men' | 'women';
	image: unknown;
	created_at: Date;
};

/**
 * Copies the catalogue from the old database. Either everything is imported or nothing is.
 * The accounts and their collections are not read.
 * The files are not copied: a stored path is `<bucket>/<name>` of the old storage.
 */
export async function importFromSupabase(source: Pool, target: Database) {
	const oldBrands = await source.query<{ id: number; name: string }>(
		'select id, name from public.brands'
	);
	const oldSneakers = await source.query<OldSneaker>(
		`select id, brand_id, model, description, sku, gender, image, created_at
		from public.sneakers`
	);

	return target.transaction(async (transaction) => {
		if (await transaction.$count(products)) {
			throw new Error('The new catalogue is not empty.');
		}

		// Those of the migrations give way to the old ones.
		await transaction.delete(brands);
		await transaction.insert(brands).values(oldBrands.rows);
		await transaction
			.insert(products)
			.values(oldSneakers.rows.map(toProduct));
		await transaction
			.insert(sneakerDetails)
			.values(oldSneakers.rows.map(toSneakerDetails));

		return {
			brands: await transaction.$count(brands),
			products: await transaction.$count(products),
		};
	});
}

function toProduct(sneaker: OldSneaker): typeof products.$inferInsert {
	return {
		id: sneaker.id,
		brandId: sneaker.brand_id,
		model: sneaker.model.trim(),
		description: sneaker.description?.trim() || null,
		createdAt: sneaker.created_at,
		...toImage(sneaker.image),
	};
}

function toSneakerDetails(
	sneaker: OldSneaker
): typeof sneakerDetails.$inferInsert {
	return {
		productId: sneaker.id,
		sku: sneaker.sku?.trim().toUpperCase() || null,
		gender: sneaker.gender,
	};
}

const STORAGE = '/storage/v1/object/public/';

/**
 * An image is `{ uri }`, sometimes encoded in JSON a second time. The app also reads
 * older shapes, but a count over the whole database found none of them. If one is
 * there on the day of the import, it stops rather than losing a picture.
 */
function toImage(image: unknown): {
	imagePath: string | null;
	imageUrl: string | null;
} {
	if (image === null) return { imagePath: null, imageUrl: null };

	const { uri } = readImage(image);
	const url = new URL(uri);
	return url.pathname.startsWith(STORAGE)
		? {
				imagePath: decodeURIComponent(
					url.pathname.slice(STORAGE.length)
				),
				imageUrl: null,
			}
		: { imagePath: null, imageUrl: uri };
}

const imageSchema = z.object({ uri: z.url() });

function readImage(image: unknown) {
	try {
		return imageSchema.parse(
			typeof image === 'string' ? JSON.parse(image) : image
		);
	} catch (cause) {
		throw new Error('An image has an unknown shape.', { cause });
	}
}
