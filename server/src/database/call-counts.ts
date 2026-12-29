import { index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/** The calls to our limited routes. A key can hold the address of a caller. */
export const callCounts = pgTable(
	'call_counts',
	{
		key: text().primaryKey(),
		count: integer().notNull(),
		/** When the count starts again. */
		endsAt: timestamp({ withTimezone: true }).notNull(),
	},
	(table) => [index().on(table.endsAt)]
);
