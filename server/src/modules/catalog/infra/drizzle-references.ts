import {
	and,
	asc,
	eq,
	inArray,
	isNotNull,
	isNull,
	type SQL,
	sql,
} from 'drizzle-orm';

import {
	type Database,
	type Transaction,
	violatedConstraint,
} from '../../../database/database';
import { BusinessError } from '../../../kernel/business-error';
import type { Files } from '../../../kernel/files';
import { normalizeBarcode, toBarcodes } from '../domain/barcode';
import type { References } from '../domain/references';
import { toReference } from './rows';
import { brands, products, sneakerBarcodes, sneakerDetails } from './schema';

export function createDrizzleReferences({
	database,
	files,
}: {
	database: Database | Transaction;
	files: Files;
}): References {
	async function find(
		condition: SQL,
		within: Database | Transaction = database
	) {
		const [row] = await within
			.select({
				product: products,
				brand: brands,
				sneaker: sneakerDetails,
			})
			.from(sneakerDetails)
			.innerJoin(products, eq(products.id, sneakerDetails.productId))
			.innerJoin(brands, eq(brands.id, products.brandId))
			.where(condition);
		return row ? toReference(row, files) : null;
	}

	const insert = ({
		sku,
		gender,
		...product
	}: typeof products.$inferInsert &
		Pick<typeof sneakerDetails.$inferInsert, 'sku' | 'gender'>) =>
		database.transaction(async (transaction) => {
			const [added] = await transaction
				.insert(products)
				.values(product)
				.returning({ id: products.id });
			await transaction
				.insert(sneakerDetails)
				.values({ productId: added!.id, sku, gender });
			return added!.id;
		});

	const hasSku = (sku: string) =>
		inArray(
			products.id,
			database
				.select({ id: sneakerDetails.productId })
				.from(sneakerDetails)
				.where(eq(sneakerDetails.sku, sku))
		);

	return {
		bySku: (sku) => find(eq(sneakerDetails.sku, sku)),

		byBarcode: (barcode) =>
			find(
				inArray(
					products.id,
					database
						.select({ id: sneakerBarcodes.productId })
						.from(sneakerBarcodes)
						.where(
							eq(
								sneakerBarcodes.barcode,
								normalizeBarcode(barcode)
							)
						)
				)
			),

		async add(reference) {
			try {
				await insert(reference);
			} catch (error) {
				// From another search, or found by its barcode.
				if (
					violatedConstraint(error) !== 'sneaker_details_sku_unique'
				) {
					throw error;
				}
			}
		},

		async keepBarcodes(sku, values) {
			const barcodes = toBarcodes(values);
			const [sneaker] = await database
				.select({ productId: sneakerDetails.productId })
				.from(sneakerDetails)
				.where(eq(sneakerDetails.sku, sku));
			if (!sneaker || barcodes.length === 0) return;

			await database
				.insert(sneakerBarcodes)
				.values(barcodes.map((barcode) => ({ ...sneaker, barcode })))
				.onConflictDoNothing();
		},

		async priceOf(sku) {
			const [price] = await database
				.select({
					value: products.estimatedValue,
					askAgainAt: products.askPriceAgainAt,
				})
				.from(products)
				.innerJoin(
					sneakerDetails,
					eq(sneakerDetails.productId, products.id)
				)
				.where(eq(sneakerDetails.sku, sku));
			return price?.askAgainAt
				? { value: price.value, askAgainAt: price.askAgainAt }
				: null;
		},

		async keepPrice(sku, { value, askAgainAt }) {
			await database
				.update(products)
				.set({
					// Without a value, this column stays as it is.
					estimatedValue: value ?? undefined,
					askPriceAgainAt: askAgainAt,
					priceWantedAt: null,
				})
				.where(hasSku(sku));
		},

		async wantPrice(sku) {
			await database
				.update(products)
				.set({ priceWantedAt: sql`now()` })
				.where(and(hasSku(sku), isNull(products.priceWantedAt)));
		},

		async wantedPrices(count) {
			const wanted = await database
				.select({
					sku: sneakerDetails.sku,
					since: products.priceWantedAt,
				})
				.from(products)
				.innerJoin(
					sneakerDetails,
					eq(sneakerDetails.productId, products.id)
				)
				.where(isNotNull(products.priceWantedAt))
				.orderBy(products.priceWantedAt)
				.limit(count);
			return wanted.map(({ sku, since }) => ({
				sku: sku!,
				since: since!,
			}));
		},

		takeWantedPrices: (count) =>
			database.transaction(async (transaction) => {
				const taken = await transaction
					.select({ id: products.id, sku: sneakerDetails.sku })
					.from(products)
					.innerJoin(
						sneakerDetails,
						eq(sneakerDetails.productId, products.id)
					)
					.where(isNotNull(products.priceWantedAt))
					.orderBy(products.priceWantedAt)
					.limit(count)
					.for('update', { of: products, skipLocked: true });
				await transaction
					.update(products)
					.set({ priceWantedAt: null })
					.where(
						inArray(
							products.id,
							taken.map(({ id }) => id)
						)
					);
				return taken.map(({ sku }) => sku!);
			}),

		async claimModels(brandId, gender) {
			await database.execute(
				sql`select pg_advisory_xact_lock(hashtext('new reference'), ${brandId})`
			);
			return database
				.select({ id: products.id, model: products.model })
				.from(products)
				.innerJoin(
					sneakerDetails,
					eq(sneakerDetails.productId, products.id)
				)
				.where(
					and(
						eq(products.brandId, brandId),
						eq(sneakerDetails.gender, gender)
					)
				)
				.orderBy(asc(products.createdAt));
		},

		async describe(reference, createdBy) {
			try {
				return await insert({ ...reference, createdBy });
			} catch (error) {
				if (
					violatedConstraint(error) ===
					'products_brand_id_brands_id_fk'
				) {
					throw new BusinessError('invalid', 'Unknown brand.');
				}
				throw error;
			}
		},

		claimPictureSearch: (referenceId) =>
			// Undoes the claim when the reference cannot be read.
			database.transaction(async (transaction) => {
				// One statement, so that two people wishing it make one search.
				const [claimed] = await transaction
					.update(products)
					.set({ pictureSearchedAt: sql`now()` })
					.where(
						and(
							eq(products.id, referenceId),
							isNull(products.imagePath),
							isNull(products.imageUrl),
							isNull(products.pictureSearchedAt)
						)
					)
					.returning({ id: products.id });
				return claimed
					? find(eq(products.id, claimed.id), transaction)
					: null;
			}),

		async releasePictureSearch(referenceId) {
			await database
				.update(products)
				.set({ pictureSearchedAt: null })
				.where(eq(products.id, referenceId));
		},

		async complete(referenceId, { sku, ...product }) {
			await database.transaction(async (transaction) => {
				await transaction
					.update(products)
					.set(product)
					.where(eq(products.id, referenceId));
				await transaction
					.update(sneakerDetails)
					.set({ sku })
					.where(eq(sneakerDetails.productId, referenceId));
			});
		},
	};
}
