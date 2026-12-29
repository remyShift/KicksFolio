import {
	index,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';

import type { ShareFilters } from '@/modules/sharing/domain/shared-collection';

import { profiles } from '../../account/infra/schema';

/** Whoever has the token of a link sees what it shows. */
export const shareLinks = pgTable(
	'share_links',
	{
		token: text().primaryKey(),
		/** A link shows the profile of its owner, so there is none without a profile. */
		ownerId: uuid()
			.notNull()
			.references(() => profiles.userId, { onDelete: 'cascade' }),
		filters: jsonb().$type<ShareFilters>().notNull(),
		/** Null for a permanent link. */
		expiresAt: timestamp({ withTimezone: true }),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [index().on(table.ownerId)]
);
