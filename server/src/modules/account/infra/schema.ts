import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	numeric,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';

const createdAt = timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp({ withTimezone: true }).notNull().defaultNow();

/** An account, to which the other tables point. Better Auth writes it, and requires these columns. */
export const users = pgTable('users', {
	id: uuid().primaryKey().defaultRandom(),
	name: text().notNull(),
	email: text().notNull().unique(),
	emailVerified: boolean().notNull().default(false),
	image: text(),
	createdAt,
	updatedAt,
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
