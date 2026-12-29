/** What a model is worth on the resale market. */
export type Price = {
	/** Null when the source knew none. */
	value: number | null;
	askedAt: Date;
};

const THIRTY_DAYS = 30 * 86_400_000;

/** A price moves slowly, and asking it costs a search. */
export function isRecent({ askedAt }: Price): boolean {
	return Date.now() - askedAt.getTime() < THIRTY_DAYS;
}
