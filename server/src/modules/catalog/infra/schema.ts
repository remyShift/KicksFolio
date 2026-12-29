import { sql } from 'drizzle-orm';
import {
	check,
	date,
	index,
	integer,
	numeric,
	pgTable,
	text,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';

import { users } from '../../account/schema';

export const brands = pgTable('brands', {
	id: integer().primaryKey(),
	name: text().notNull().unique(),
});

/** What the catalogue says of any product. What only a sneaker has is in sneakerDetails. */
export const products = pgTable(
	'products',
	{
		id: uuid().primaryKey().defaultRandom(),
		brandId: integer()
			.notNull()
			.references(() => brands.id),
		model: text().notNull(),
		description: text(),
		/** A picture we store. */
		imagePath: text(),
		/** A picture hosted by someone else. */
		imageUrl: text(),
		/** In dollars, on the resale market. Null when the source knew none. */
		estimatedValue: numeric({ precision: 10, scale: 2, mode: 'number' }),
		/** When this price is too old. Null when the source was never asked. */
		askPriceAgainAt: timestamp({ withTimezone: true }),
		/** When the source was asked for a picture. Null when it was not, or did not answer. */
		pictureSearchedAt: timestamp({ withTimezone: true }),
		/** Null once the account is deleted, or when the product was imported. */
		createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index().on(table.brandId),
		check(
			'products_single_image',
			sql`num_nonnulls(${table.imagePath}, ${table.imageUrl}) <= 1`
		),
	]
);

export const sneakerDetails = pgTable(
	'sneaker_details',
	{
		productId: uuid()
			.primaryKey()
			.references(() => products.id, { onDelete: 'cascade' }),
		sku: text().unique(),
		gender: text({ enum: ['men', 'women'] }).notNull(),
	},
	(table) => [
		check(
			'sneaker_details_sku_normalized',
			sql`${table.sku} = upper(trim(${table.sku})) and ${table.sku} <> ''`
		),
		check(
			'sneaker_details_gender_known',
			sql`${table.gender} in ('men', 'women')`
		),
	]
);

/** Every size of a model has its own. Without the zeros in front, see normalizeBarcode. */
export const sneakerBarcodes = pgTable(
	'sneaker_barcodes',
	{
		barcode: text().primaryKey(),
		productId: uuid()
			.notNull()
			.references(() => sneakerDetails.productId, {
				onDelete: 'cascade',
			}),
	},
	(table) => [
		index().on(table.productId),
		check(
			'sneaker_barcodes_normalized',
			sql`${table.barcode} ~ '^[1-9][0-9]{0,13}$'`
		),
	]
);

/** What we asked the source of sneakers each day, to stay under what its free plan gives. */
export const sourceCalls = pgTable('kicksdb_calls', {
	day: date().primaryKey(),
	calls: integer().notNull(),
	/** The last time it said that we have no more credits. */
	refusedAt: timestamp({ withTimezone: true }),
});
