import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	pgTable,
	text,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';

import { profiles, users } from '../../account/infra/schema';

const accountId = () =>
	uuid().references(() => users.id, { onDelete: 'cascade' });

/** `actorId` did something that `recipientId` wants to know. */
export const notifications = pgTable(
	'notifications',
	{
		id: uuid().primaryKey().defaultRandom(),
		recipientId: accountId().notNull(),
		actorId: uuid()
			.notNull()
			.references(() => profiles.userId, { onDelete: 'cascade' }),
		type: text({ enum: ['item_added', 'user_followed'] }).notNull(),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		/** Null until it is read. */
		readAt: timestamp({ withTimezone: true }),
	},
	(table) => [
		index().on(table.recipientId),
		index().on(table.actorId, table.createdAt),
		check(
			'notifications_type_known',
			sql`${table.type} in ('item_added', 'user_followed')`
		),
	]
);

/** An account without a row gets every notification. */
export const notificationSettings = pgTable('notification_settings', {
	userId: accountId().primaryKey(),
	newItems: boolean().notNull().default(true),
	newFollowers: boolean().notNull().default(true),
});

/** A phone belongs to the last account that signed in on it. */
export const devices = pgTable(
	'devices',
	{
		/** The one Expo gives to the app. */
		pushToken: text().primaryKey(),
		userId: accountId().notNull(),
		language: text({ enum: ['en', 'fr'] }).notNull(),
	},
	(table) => [
		index().on(table.userId),
		check('devices_language_known', sql`${table.language} in ('en', 'fr')`),
	]
);
