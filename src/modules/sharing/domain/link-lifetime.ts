/** How long a link can work, from the shortest. */
export const LINK_LIFETIMES = ['day', 'week', 'month', 'permanent'] as const;

export type LinkLifetime = (typeof LINK_LIFETIMES)[number];

/** Unless its owner chooses another. */
export const DEFAULT_LIFETIME: LinkLifetime = 'week';

const DAYS: Record<LinkLifetime, number | null> = {
	day: 1,
	week: 7,
	month: 30,
	permanent: null,
};

const DAY = 24 * 60 * 60 * 1000;

/** When a link made at `from` stops working. Null when it never does. */
export function expiryOf(lifetime: LinkLifetime, from: Date): Date | null {
	const days = DAYS[lifetime];
	return days === null ? null : new Date(from.getTime() + days * DAY);
}

export const hasExpired = (expiresAt: Date | null, now: Date) =>
	expiresAt !== null && expiresAt <= now;
