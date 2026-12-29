/** What a model is worth on the resale market. */
export type Price = {
	/** Null when the source knew none. */
	value: number | null;
	askAgainAt: Date;
};

const HOUR = 3_600_000;
const PRICE_LIFETIME_MS = 30 * 24 * HOUR;

/** A price moves slowly, and asking it costs a search. */
export const freshPrice = (value: Price['value']): Price => ({
	value,
	askAgainAt: new Date(Date.now() + PRICE_LIFETIME_MS),
});

/** The source failed: the next searches do not wait for it again. */
export const noAnswer = (): Price => ({
	value: null,
	askAgainAt: new Date(Date.now() + HOUR),
});
