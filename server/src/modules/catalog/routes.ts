import { eq } from 'drizzle-orm';
import { z } from 'zod';

import {
	type FoundReference,
	normalizeSku,
} from '@/modules/catalog/domain/reference-search';

import { type Database, violatedConstraint } from '../../database/database';
import type { Files } from '../../files/files';
import { HttpError } from '../../http/errors';
import { countIn } from '../../http/rate-limit';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import type { KicksDb } from './kicksdb';
import { DEFAULT_GENDER, OTHER_BRAND_ID, toReference } from './reference';
import { brands, products, sneakerDetails } from './schema';

// Both end up in a filter of KicksDB: nothing that could change its meaning.
const searchSchema = z.union([
	z.strictObject({
		sku: z
			.string()
			.transform(normalizeSku)
			.pipe(z.string().regex(/^[A-Z0-9][A-Z0-9 ./-]{1,49}$/)),
	}),
	z.strictObject({ barcode: z.string().regex(/^\d{8,14}$/) }),
]);

/** For one account, since everyone shares the calls of the month. */
export const KICKSDB_LIMIT = { calls: 100, seconds: 86_400 };

type Dependencies = { database: Database; files: Files; kicksDb: KicksDb };

export function catalogRoutes({
	database,
	files,
	kicksDb,
}: Dependencies): Route[] {
	return [
		{
			// The answer is null when nothing matches.
			method: 'get',
			path: '/references/search',
			access: 'account',
			limit: { calls: 60, seconds: 3600 },
			handle: async (req, res, account) => {
				const search = parse(searchSchema, req.query);

				if ('sku' in search) {
					const known = await findInCatalog(
						database,
						files,
						search.sku
					);
					if (known) {
						res.json(known);
						return;
					}
				}

				if (
					!(await countIn(
						database,
						`${account.id}|kicksdb`,
						KICKSDB_LIMIT
					))
				) {
					throw new HttpError(
						'too_many_requests',
						'Too many new references today. Try again tomorrow.'
					);
				}
				const found =
					'sku' in search
						? await kicksDb.bySku(search.sku)
						: await kicksDb.byBarcode(search.barcode);
				if (found) await saveInCatalog(database, found);
				res.json(found);
			},
		},
	];
}

async function findInCatalog(
	database: Database,
	files: Files,
	sku: string
): Promise<FoundReference | null> {
	const [row] = await database
		.select({ product: products, brand: brands, sneaker: sneakerDetails })
		.from(sneakerDetails)
		.innerJoin(products, eq(products.id, sneakerDetails.productId))
		.innerJoin(brands, eq(brands.id, products.brandId))
		.where(eq(sneakerDetails.sku, sku));
	if (!row) return null;

	const { id: _, ...reference } = toReference(row, files);
	return { ...reference, estimatedValue: null };
}

/**
 * The only way a SKU or an outside picture enters the catalogue: the app then adds an item
 * by its SKU, and gets this reference.
 */
async function saveInCatalog(
	database: Database,
	{ brand, model, sku, gender, description, imageUrl }: FoundReference
) {
	// Without a SKU, nobody could find it again.
	if (!sku || !model) return;

	try {
		await database.transaction(async (transaction) => {
			const [product] = await transaction
				.insert(products)
				.values({
					brandId: brand?.id ?? OTHER_BRAND_ID,
					model,
					description,
					imageUrl,
				})
				.returning({ id: products.id });
			await transaction.insert(sneakerDetails).values({
				productId: product!.id,
				sku,
				gender: gender ?? DEFAULT_GENDER,
			});
		});
	} catch (error) {
		// Already there: from another search, or found by its barcode.
		if (violatedConstraint(error) !== 'sneaker_details_sku_unique') {
			throw error;
		}
	}
}
