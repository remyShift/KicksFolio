import { sql } from 'drizzle-orm';
import {
	bigint,
	boolean,
	check,
	index,
	integer,
	numeric,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';

const createdAt = timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp({ withTimezone: true }).notNull().defaultNow();

// Better Auth owns the next five tables, and requires these columns.

export const users = pgTable('users', {
	id: uuid().primaryKey().defaultRandom(),
	name: text().notNull(),
	email: text().notNull().unique(),
	emailVerified: boolean().notNull().default(false),
	image: text(),
	createdAt,
	updatedAt,
});

const userId = uuid()
	.notNull()
	.references(() => users.id, { onDelete: 'cascade' });

export const sessions = pgTable(
	'sessions',
	{
		id: uuid().primaryKey().defaultRandom(),
		userId,
		token: text().notNull().unique(),
		expiresAt: timestamp({ withTimezone: true }).notNull(),
		ipAddress: text(),
		userAgent: text(),
		createdAt,
		updatedAt,
	},
	(table) => [index().on(table.userId)]
);

/** One way to sign in to a user: an email and a password, Google or Apple. */
export const accounts = pgTable(
	'accounts',
	{
		id: uuid().primaryKey().defaultRandom(),
		userId,
		accountId: text().notNull(),
		providerId: text().notNull(),
		accessToken: text(),
		refreshToken: text(),
		idToken: text(),
		accessTokenExpiresAt: timestamp({ withTimezone: true }),
		refreshTokenExpiresAt: timestamp({ withTimezone: true }),
		scope: text(),
		password: text(),
		createdAt,
		updatedAt,
	},
	(table) => [
		index().on(table.userId),
		uniqueIndex().on(table.providerId, table.accountId),
	]
);

export const verifications = pgTable(
	'verifications',
	{
		id: uuid().primaryKey().defaultRandom(),
		identifier: text().notNull(),
		value: text().notNull(),
		expiresAt: timestamp({ withTimezone: true }).notNull(),
		createdAt,
		updatedAt,
	},
	(table) => [index().on(table.identifier)]
);

/** Also counts the calls to our own limited routes. */
export const rateLimits = pgTable('rate_limits', {
	id: uuid().primaryKey().defaultRandom(),
	key: text().notNull().unique(),
	count: integer().notNull(),
	lastRequest: bigint({ mode: 'number' }).notNull(),
});

/** What someone shows of themselves. An account has none until they choose a username. */
export const profiles = pgTable(
	'profiles',
	{
		userId: uuid()
			.primaryKey()
			.references(() => users.id, { onDelete: 'cascade' }),
		username: text().notNull(),
		size: numeric({ precision: 3, scale: 1, mode: 'number' }).notNull(),
		sizeUnit: text({ enum: ['EU', 'US'] }).notNull(),
		instagramUsername: text(),
		isInstagramVisible: boolean().notNull(),
		/** A picture we store. */
		picturePath: text(),
	},
	(table) => [
		uniqueIndex('profiles_username_unique').on(
			sql`lower(${table.username})`
		),
		check(
			'profiles_size_exists',
			sql`(${table.sizeUnit} = 'EU' and ${table.size} between 35 and 50)
				or (${table.sizeUnit} = 'US' and ${table.size} between 3 and 17)`
		),
	]
);
