import { setTimeout as sleep } from 'node:timers/promises';

import type { Database } from '../../../database/database';
import type { CountWithin } from '../../../kernel/limit';
import { groupedSource } from '../domain/grouped-source';
import type { References } from '../domain/references';
import type { SneakerCalls, SneakerSource } from '../domain/sneaker-source';
import { createDrizzleWaitingSearches } from './drizzle-waiting-searches';

/** The key of the turns, among our other limits. */
export const TURN = 'call to the source';

/** Often enough to answer soon, without keeping the database busy. */
const LOOKS_PER_CALL = 4;

/**
 * The searches and the turns are in the database, because each instance of a serverless
 * function has its own memory, and the source counts the calls of all of them.
 */
export function createSharedSource(
	calls: SneakerCalls,
	{
		database,
		references,
		countWithin,
		waitUntil,
		secondsBetweenCalls = 1.1,
	}: {
		database: Database;
		references: References;
		countWithin: CountWithin;
		/** Lets the work end after the answer. */
		waitUntil: (work: Promise<unknown>) => void;
		secondsBetweenCalls?: number;
	}
): SneakerSource {
	return groupedSource({
		calls,
		waiting: createDrizzleWaitingSearches(database),
		references,
		inBackground: (work) => waitUntil(work.catch(console.error)),
		takeTurn: () =>
			countWithin(TURN, {
				calls: 1,
				seconds: secondsBetweenCalls,
			}),
		pause: () => sleep((secondsBetweenCalls * 1000) / LOOKS_PER_CALL),
	});
}
