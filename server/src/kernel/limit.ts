/** At most this many calls in this time. */
export type Limit = { calls: number; seconds: number };

/** Counts one more call under this key, and says whether it was still allowed. */
export type CountWithin = (key: string, limit: Limit) => Promise<boolean>;
