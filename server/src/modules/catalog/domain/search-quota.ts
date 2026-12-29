import type { CountWithin, Limit } from '../../../kernel/limit';
import { searchUnavailable, type SneakerSource } from './sneaker-source';

/**
 * The free plan of the source gives 500 credits a month, and a search costs 0.8. The rest
 * covers simultaneous searches.
 */
export const MONTHLY_SEARCHES = 600;

/** Rather than the calendar month, since the month of the plan can start on any day. */
const MONTH_IN_DAYS = 31;

/** For one account, since everyone shares the searches of the month. */
export const DAILY_SEARCHES: Limit = { calls: 100, seconds: 86_400 };

/** The searches that the source answered, day by day. */
export type SearchCount = {
	/** Today is the last of these days. */
	overLast(days: number): Promise<number>;
	add(): Promise<void>;
};

/** Counts this search, and says whether the account still had the right to it. */
export type MaySearch = (accountId: string) => Promise<boolean>;

export function dailyQuota(countWithin: CountWithin): MaySearch {
	return (accountId) =>
		countWithin(`${accountId}|new reference`, DAILY_SEARCHES);
}

/** Stops asking the source before its quota ends. */
export function withinMonthlyQuota(
	source: SneakerSource,
	count: SearchCount
): SneakerSource {
	async function countSearch() {
		if ((await count.overLast(MONTH_IN_DAYS)) >= MONTHLY_SEARCHES) {
			console.error('The monthly limit of searches is reached.');
			throw searchUnavailable();
		}
		await count.add();
	}

	return {
		bySku: async (sku) => {
			await countSearch();
			return source.bySku(sku);
		},
		byBarcode: async (barcode) => {
			await countSearch();
			return source.byBarcode(barcode);
		},
		byName: async (name) => {
			await countSearch();
			return source.byName(name);
		},
	};
}
