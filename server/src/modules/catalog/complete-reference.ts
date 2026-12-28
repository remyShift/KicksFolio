import { and, eq, isNull, sql } from 'drizzle-orm';

import { isSameModel } from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import type { Database } from '../../database/database';
import { BusinessError } from '../../kernel/business-error';
import { DEFAULT_GENDER, OTHER_BRAND_ID } from './domain/references';
import type { MaySearch } from './domain/search-quota';
import type { SneakerSource } from './domain/sneaker-source';
import { brands, products, sneakerDetails } from './infra/schema';

type Dependencies = {
	database: Database;
	source: SneakerSource;
	maySearch: MaySearch;
};

/**
 * Looks for the picture of a reference that has none, such as one described by hand. Asks
 * the source once for each reference. Never throws: the reference then stays as it is.
 */
export async function completeReference(
	{ database, source, maySearch }: Dependencies,
	accountId: string,
	referenceId: string
) {
	const isIt = eq(products.id, referenceId);
	// Claimed in one statement, so that two people wishing it make one search.
	const [claimed] = await database
		.update(products)
		.set({ pictureSearchedAt: sql`now()` })
		.where(
			and(
				isIt,
				isNull(products.imagePath),
				isNull(products.imageUrl),
				isNull(products.pictureSearchedAt)
			)
		)
		.returning({ id: products.id });
	if (!claimed) return;

	try {
		if (!(await maySearch(accountId))) {
			throw new BusinessError('limit_reached', 'No more search today.');
		}
		const found = await findInSource(database, source, referenceId);
		if (found) await complete(database, referenceId, found);
	} catch (error) {
		// The source already logs its own.
		if (!(error instanceof BusinessError)) console.error(error);
		// Nobody knows yet: the next wish asks again.
		await database
			.update(products)
			.set({ pictureSearchedAt: null })
			.where(isIt);
	}
}

/** Only what is surely the same sneaker: everyone will see the picture. */
async function findInSource(
	database: Database,
	source: SneakerSource,
	referenceId: string
): Promise<FoundReference | null> {
	const [reference] = await database
		.select({
			brand: brands,
			model: products.model,
			sku: sneakerDetails.sku,
			gender: sneakerDetails.gender,
		})
		.from(products)
		.innerJoin(brands, eq(brands.id, products.brandId))
		.innerJoin(sneakerDetails, eq(sneakerDetails.productId, products.id))
		.where(eq(products.id, referenceId));
	const { brand, model, sku, gender } = reference!;
	if (sku) return source.bySku(sku);

	const isKnownBrand = brand.id !== OTHER_BRAND_ID;
	const results = await source.byName(
		isKnownBrand ? `${brand.name} ${model}` : model
	);
	const matches = results.filter(
		(result) =>
			(result.brand?.id ?? OTHER_BRAND_ID) === brand.id &&
			(result.gender ?? DEFAULT_GENDER) === gender &&
			isSameModel(withoutGender(result.model), withoutGender(model))
	);
	// Several colours can share one name: nothing says which one it is.
	return matches.length === 1 ? matches[0]! : null;
}

/** "Dunk Low Panda (Women's)" is the model "Dunk Low Panda". */
const withoutGender = (model: string) =>
	model.replace(/\s*\(women['‘’]?s\)$/i, '');

async function complete(
	database: Database,
	referenceId: string,
	{ imageUrl, description, sku }: FoundReference
) {
	await database.transaction(async (transaction) => {
		await transaction
			.update(products)
			.set({
				imageUrl,
				description: sql`coalesce(${products.description}, ${description})`,
			})
			.where(eq(products.id, referenceId));

		// Another reference may have it already.
		const isFree =
			sku &&
			(await transaction.$count(
				sneakerDetails,
				eq(sneakerDetails.sku, sku)
			)) === 0;
		if (isFree) {
			await transaction
				.update(sneakerDetails)
				.set({ sku })
				.where(eq(sneakerDetails.productId, referenceId));
		}
	});
}
