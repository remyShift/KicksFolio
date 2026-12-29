import type { Request } from 'express';
import { isIPv6 } from 'node:net';

import type { CountWithin, Limit } from '../kernel/limit';

/** Vercel sets it on every request, whatever the caller sends. Another host needs its own. */
export const CLIENT_IP_HEADER = 'x-vercel-forwarded-for';

/** How many groups an IPv6 address has, and how many of them name the network. */
const ADDRESS_GROUPS = 8;
const NETWORK_GROUPS = 4;

/** Counts this call, and says whether its caller still had the right to it. */
export type CountCall = (
	req: Request,
	limit: Limit,
	/** Whose calls are counted together. */
	caller: 'address' | 'everyone'
) => Promise<boolean>;

export function countCallsWith(countWithin: CountWithin): CountCall {
	return (req, limit, caller) => {
		const ip = req.get(CLIENT_IP_HEADER) ?? req.socket.remoteAddress ?? '';
		const who = caller === 'everyone' ? caller : networkOf(ip);
		return countWithin(`${who}|${req.route.path}`, limit);
	};
}

/** One connection gets a whole /64 in IPv6, and can use another address for each call. */
function networkOf(ip: string) {
	const [, ipv4] = /^::ffff:([\d.]+)$/i.exec(ip) ?? [];
	if (ipv4) return ipv4;
	if (!isIPv6(ip)) return ip;

	const [start = [], end = []] = ip
		.split('::')
		.map((part) => part.split(':').filter(Boolean));
	const zeros = Array(ADDRESS_GROUPS - start.length - end.length).fill('0');
	return [...start, ...zeros, ...end]
		.slice(0, NETWORK_GROUPS)
		.map((group) => parseInt(group, 16).toString(16))
		.join(':');
}
