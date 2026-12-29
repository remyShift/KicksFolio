import { sql } from 'drizzle-orm';
import {
	check,
	index,
	pgTable,
	primaryKey,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';

import { profiles } from '../../account/infra/schema';

const profileId = () =>
	uuid()
		.notNull()
		.references(() => profiles.userId, { onDelete: 'cascade' });

export const follows = pgTable(
	'follows',
	{
		followerId: profileId(),
		followedId: profileId(),
		followedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.followerId, table.followedId] }),
		index().on(table.followedId),
		check(
			'follows_not_oneself',
			sql`${table.followerId} <> ${table.followedId}`
		),
	]
);
