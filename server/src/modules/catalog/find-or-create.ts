import { and, asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';

import { isSameModel } from '@/modules/catalog/domain/reference';

import type { Transaction } from '../../database/database';
import {
	DEFAULT_GENDER,
	MAX_LENGTH,
	OTHER_BRAND_ID,
} from './domain/references';
import { products, sneakerDetails } from './infra/schema';

/** What someone says of a sneaker. Its picture is not read: the catalogue is shared by everyone. */
export const describedReference = z.object({
	brand: z.object({ id: z.int() }).nullable(),
	model: z.string().trim().min(1).max(MAX_LENGTH.model),
	sku: z.string().trim().toUpperCase().max(MAX_LENGTH.sku).nullable(),
	gender: z
		.enum(['men', 'women'])
		.nullable()
		.transform((gender) => gender ?? DEFAULT_GENDER),
	description: z.string().trim().max(MAX_LENGTH.description).nullable(),
});

type DescribedReference = z.output<typeof describedReference>;

/**
 * Gives the id of the reference with this SKU, or else of the same model of the brand.
 * Creates it when there is none, without the SKU: nothing proves that it is the right one.
 */
export async function findOrCreateReference(
	transaction: Transaction,
	accountId: string,
	{ brand, model, sku, gender, description }: DescribedReference
): Promise<string> {
	const brandId = brand?.id ?? OTHER_BRAND_ID;

	if (sku) {
		const [match] = await transaction
			.select({ id: sneakerDetails.productId })
			.from(sneakerDetails)
			.where(eq(sneakerDetails.sku, sku));
		if (match) return match.id;
	}

	// Until the end of the transaction, so that two people adding the same new model share it.
	await transaction.execute(
		sql`select pg_advisory_xact_lock(hashtext('new reference'), ${brandId})`
	);
	const models = await transaction
		.select({ id: products.id, model: products.model })
		.from(products)
		.innerJoin(sneakerDetails, eq(sneakerDetails.productId, products.id))
		.where(
			and(
				eq(products.brandId, brandId),
				eq(sneakerDetails.gender, gender)
			)
		)
		.orderBy(asc(products.createdAt));
	const match = models.find((product) => isSameModel(product.model, model));
	if (match) return match.id;

	const [created] = await transaction
		.insert(products)
		.values({
			brandId,
			model,
			description: description || null,
			createdBy: accountId,
		})
		.returning({ id: products.id });
	await transaction
		.insert(sneakerDetails)
		.values({ productId: created!.id, gender });
	return created!.id;
}
