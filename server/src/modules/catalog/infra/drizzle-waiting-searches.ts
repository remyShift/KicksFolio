import { eq, inArray, lt, not, sql } from 'drizzle-orm';

import type { Database } from '../../../database/database';
import type { WaitingSearches } from '../domain/waiting-searches';
import { waitingSearches } from './schema';

/** Well after the longest wait: whoever added it is gone without removing it. */
const LONGEST_LIFE = '30 seconds';

export function createDrizzleWaitingSearches(
	database: Database
): WaitingSearches {
	const forgetTheAbandoned = () =>
		database
			.delete(waitingSearches)
			.where(
				lt(
					waitingSearches.addedAt,
					sql`now() - ${LONGEST_LIFE}::interval`
				)
			);

	return {
		async add(wanted) {
			await forgetTheAbandoned();
			const [search] = await database
				.insert(waitingSearches)
				.values({ wanted })
				.returning({ id: waitingSearches.id });
			return search!.id;
		},
		take: (count) =>
			database.transaction(async (transaction) => {
				const taken = await transaction
					.select({
						id: waitingSearches.id,
						wanted: waitingSearches.wanted,
					})
					.from(waitingSearches)
					.where(not(waitingSearches.isTaken))
					.orderBy(waitingSearches.addedAt)
					.limit(count)
					// What another server is taking is not ours, and we do not wait for it.
					.for('update', { skipLocked: true });
				await transaction
					.update(waitingSearches)
					.set({ isTaken: true })
					.where(
						inArray(
							waitingSearches.id,
							taken.map(({ id }) => id)
						)
					);
				return taken;
			}),
		async answer(answers) {
			const given = sql`jsonb_to_recordset(${JSON.stringify(answers)}::jsonb) as given(id uuid, answer jsonb)`;
			await database
				.update(waitingSearches)
				.set({ answer: sql`given.answer` })
				.from(given)
				.where(eq(waitingSearches.id, sql`given.id`));
		},
		async stateOf(id) {
			const [search] = await database
				.select({
					isTaken: waitingSearches.isTaken,
					answer: waitingSearches.answer,
				})
				.from(waitingSearches)
				.where(eq(waitingSearches.id, id));
			return search!.answer ?? (search!.isTaken ? 'asked' : 'waiting');
		},
		async remove(id) {
			await database
				.delete(waitingSearches)
				.where(eq(waitingSearches.id, id));
		},
	};
}
