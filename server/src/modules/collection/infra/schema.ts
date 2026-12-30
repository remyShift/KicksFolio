import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	integer,
	numeric,
	pgTable,
	primaryKey,
	text,
	timestamp,
	unique,
	uuid,
} from 'drizzle-orm/pg-core';

import type {
	GarmentColor,
	GarmentType,
} from '@/modules/collection/domain/garment';

import { users } from '../../account/infra/schema';
import { brands, products } from '../../catalog/infra/schema';

/** One piece someone owns. Owning the same product twice is allowed. */
export const collectionItems = pgTable(
	'collection_items',
	{
		id: uuid().primaryKey().defaultRandom(),
		ownerId: uuid()
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		/** Null for a garment, which has no model in the catalogue. */
		productId: uuid().references(() => products.id),
		/** When its owner corrects the name of the product, which everyone shares. */
		modelName: text(),
		condition: integer(),
		status: text({ enum: ['rocking', 'selling', 'stocking'] }),
		/** In dollars, like the estimated value. Null when unknown, 0 for a gift. */
		pricePaid: numeric({ precision: 10, scale: 2, mode: 'number' }),
		estimatedValue: numeric({ precision: 10, scale: 2, mode: 'number' }),
		/** What only its owner reads. */
		note: text(),
		addedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index().on(table.ownerId),
		index().on(table.productId),
		check(
			'collection_items_condition_range',
			sql`${table.condition} between 1 and 10`
		),
		check(
			'collection_items_status_known',
			sql`${table.status} in ('rocking', 'selling', 'stocking')`
		),
		// They may be missing from a garment only.
		check(
			'collection_items_sneaker_complete',
			sql`${table.productId} is null or (${table.condition} is not null and ${table.status} is not null)`
		),
		check(
			'collection_items_amounts_positive',
			sql`${table.pricePaid} >= 0 and ${table.estimatedValue} >= 0`
		),
	]
);

/** Both sizes are kept: one EU size can match several US ones. */
export const sneakerItemDetails = pgTable(
	'sneaker_item_details',
	{
		itemId: uuid()
			.primaryKey()
			.references(() => collectionItems.id, { onDelete: 'cascade' }),
		sizeEu: numeric({ precision: 3, scale: 1, mode: 'number' }).notNull(),
		sizeUs: numeric({ precision: 3, scale: 1, mode: 'number' }).notNull(),
		hasOriginalBox: boolean().notNull(),
		isDeadstock: boolean().notNull(),
	},
	(table) => [
		check(
			'sneaker_item_details_size_range',
			sql`${table.sizeEu} between 35 and 50 and ${table.sizeUs} between 3 and 17`
		),
	]
);

/** What only a garment has. */
export const clothingItemDetails = pgTable(
	'clothing_item_details',
	{
		itemId: uuid()
			.primaryKey()
			.references(() => collectionItems.id, { onDelete: 'cascade' }),
		type: text().$type<GarmentType>().notNull(),
		color: text().$type<GarmentColor>().notNull(),
		name: text(),
		size: text(),
		hasTags: boolean().notNull(),
		brandId: integer().references(() => brands.id),
		/** One that the catalogue does not know, as its owner typed it. */
		unverifiedBrand: text(),
		isUnbranded: boolean().notNull().default(false),
	},
	(table) => [
		check(
			'clothing_item_details_one_brand',
			sql`num_nonnulls(${table.brandId}, ${table.unverifiedBrand}, nullif(${table.isUnbranded}, false)) <= 1`
		),
	]
);

/** A photo is sent first, then given to an item. Until then it has no item and no position. */
export const itemPhotos = pgTable(
	'item_photos',
	{
		id: uuid().primaryKey().defaultRandom(),
		ownerId: uuid()
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		itemId: uuid().references(() => collectionItems.id, {
			onDelete: 'cascade',
		}),
		path: text().notNull(),
		position: integer(),
		receivedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		index().on(table.ownerId),
		unique().on(table.itemId, table.position),
		check('item_photos_position_positive', sql`${table.position} >= 0`),
		check(
			'item_photos_position_with_item',
			sql`(${table.itemId} is null) = (${table.position} is null)`
		),
	]
);

export const wishlistItems = pgTable(
	'wishlist_items',
	{
		ownerId: uuid()
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		productId: uuid()
			.notNull()
			.references(() => products.id),
		addedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.ownerId, table.productId] }),
		index().on(table.productId),
	]
);
