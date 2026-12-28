import { sql } from 'drizzle-orm';
import type { Request } from 'express';
import { isIPv6 } from 'node:net';

import type { Database } from '../database/database';
import { rateLimits } from '../modules/account/schema';

/** Vercel sets it on every request, whatever the caller sends. Another host needs its own. */
export const CLIENT_IP_HEADER = 'x-vercel-forwarded-for';

export type Limit = { calls: number; seconds: number };

/** Counts this call, and says whether its caller still had the right to it. */
export type CountCall = (
	req: Request,
	limit: Limit,
	/** Whose calls are counted together. */
	caller: 'address' | 'everyone'
) => Promise<boolean>;

/** One connection gets a whole /64 in IPv6, and can use another address for each call. */
function networkOf(ip: string) {
	const [, ipv4] = /^::ffff:([\d.]+)$/i.exec(ip) ?? [];
	if (ipv4) return ipv4;
	if (!isIPv6(ip)) return ip;

	const [start = [], end = []] = ip
		.split('::')
		.map((part) => part.split(':').filter(Boolean));
	const zeros = Array(8 - start.length - end.length).fill('0');
	return [...start, ...zeros, ...end]
		.slice(0, 4)
		.map((group) => parseInt(group, 16).toString(16))
		.join(':');
}

/**
 * Counts a call, and says whether it was still allowed. In the database, because each
 * instance of a serverless function has its own memory.
 *
 * `lastRequest` is the end of the window, not its start: Better Auth shares the table and
 * deletes the rows whose `lastRequest` is over a minute old, so ours last until they end.
 */
export async function countIn(
	database: Database,
	key: string,
	{ calls, seconds }: Limit
) {
	const now = Date.now();
	const end = now + seconds * 1000;
	const isOver = sql`${rateLimits.lastRequest} <= ${now}`;

	// One statement, so that simultaneous calls are all counted.
	const [counter] = await database
		.insert(rateLimits)
		.values({ key: `v1|${key}`, count: 1, lastRequest: end })
		.onConflictDoUpdate({
			target: rateLimits.key,
			set: {
				count: sql`case when ${isOver} then 1 else ${rateLimits.count} + 1 end`,
				lastRequest: sql`case when ${isOver} then ${end} else ${rateLimits.lastRequest} end`,
			},
		})
		.returning({ count: rateLimits.count });
	return counter!.count <= calls;
}

export function countCallsIn(database: Database): CountCall {
	return (req, limit, caller) => {
		const ip = req.get(CLIENT_IP_HEADER) ?? req.socket.remoteAddress ?? '';
		const who = caller === 'everyone' ? caller : networkOf(ip);
		return countIn(database, `${who}|${req.route.path}`, limit);
	};
}
