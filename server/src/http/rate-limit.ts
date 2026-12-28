import { sql } from 'drizzle-orm';
import type { Request } from 'express';

import type { Database } from '../database/database';
import { rateLimits } from '../modules/account/schema';

/** Vercel sets it on every request, whatever the caller sends. Another host needs its own. */
export const CLIENT_IP_HEADER = 'x-vercel-forwarded-for';

export type Limit = { calls: number; seconds: number };

/** Counts this call, and says whether its address still had the right to it. */
export type CountCall = (req: Request, limit: Limit) => Promise<boolean>;

/** In the database: each instance of a serverless function has its own memory. */
export function countCallsIn(database: Database): CountCall {
	return async (req, { calls, seconds }) => {
		const ip = req.get(CLIENT_IP_HEADER) ?? req.socket.remoteAddress;
		const now = Date.now();
		const isOver = sql`${rateLimits.lastRequest} <= ${now - seconds * 1000}`;

		// One statement, so that simultaneous calls are all counted.
		const [counter] = await database
			.insert(rateLimits)
			.values({
				key: `v1|${ip}|${req.route.path}`,
				count: 1,
				lastRequest: now,
			})
			.onConflictDoUpdate({
				target: rateLimits.key,
				set: {
					count: sql`case when ${isOver} then 1 else ${rateLimits.count} + 1 end`,
					// The start of the window, for our own keys.
					lastRequest: sql`case when ${isOver} then ${now} else ${rateLimits.lastRequest} end`,
				},
			})
			.returning({ count: rateLimits.count });
		return counter!.count <= calls;
	};
}
