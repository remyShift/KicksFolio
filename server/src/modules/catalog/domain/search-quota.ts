import { BusinessError } from '../../../kernel/business-error';
import type { CountWithin, Limit } from '../../../kernel/limit';
import { searchesUsedUp, type SneakerSource } from './sneaker-source';

/**
 * The free plan of the source gives 500 credits a month, and a search costs 0.8. The rest
 * covers simultaneous searches.
 */
export const MONTHLY_SEARCHES = 600;

/** Early enough to decide what to do before the searches stop. */
export const WARNING_SEARCHES = 480;

/** Rather than the calendar month, since the month of the plan can start on any day. */
const MONTH_IN_DAYS = 31;

/** The source does not say when it has credits again: someone then tries. */
const PAUSE = 60 * 60_000;

/** For one account, since everyone shares the searches of the month. */
export const DAILY_SEARCHES: Limit = { calls: 100, seconds: 86_400 };

/** The searches that may have cost credits, day by day. */
export type SearchCount = {
	/** Today is the last of these days. */
	overLast(days: number): Promise<number>;
	add(): Promise<void>;
	/** The source has no more credits. */
	refuse(): Promise<void>;
	lastRefusal(): Promise<Date | null>;
};

/** Counts this search, and says whether the account still had the right to it. */
export type MaySearch = (accountId: string) => Promise<boolean>;

export function dailyQuota(countWithin: CountWithin): MaySearch {
	return (accountId) =>
		countWithin(`${accountId}|new reference`, DAILY_SEARCHES);
}

export type SearchWarning = {
	/** `used_up` is our own limit, `source_empty` is what the source itself says. */
	level: 'running_low' | 'used_up' | 'source_empty';
	/** Over the last 31 days. */
	searches: number;
};

/** Tells the owner of the server, who alone can do something about it. */
export type WarnOwner = (warning: SearchWarning) => Promise<void>;

/** Each level once a day, since every search of the day would say the same. */
export function oncePerDay(
	warnOwner: WarnOwner,
	countWithin: CountWithin
): WarnOwner {
	return async (warning) => {
		const isFirst = await countWithin(`search limit|${warning.level}`, {
			calls: 1,
			seconds: 86_400,
		});
		if (isFirst) await warnOwner(warning);
	};
}

/** Nobody waits for the warning to get their search. `waitUntil` lets it end after the answer. */
export function inBackground(
	warnOwner: WarnOwner,
	waitUntil: (work: Promise<unknown>) => void
): WarnOwner {
	return async (warning) =>
		waitUntil(warnOwner(warning).catch(console.error));
}

const isSourceEmpty = (error: unknown) =>
	error instanceof BusinessError && error.reason === 'searches_used_up';

/** Stops asking the source before its quota ends. */
export function withinMonthlyQuota(
	source: SneakerSource,
	count: SearchCount,
	warnOwner: WarnOwner
): SneakerSource {
	async function warn(warning: SearchWarning) {
		console.error(
			`[search-limit] ${warning.level}: ${warning.searches} of ${MONTHLY_SEARCHES} searches`
		);
		await warnOwner(warning).catch(console.error);
	}

	async function counted<T>(search: () => Promise<T>): Promise<T> {
		const past = await count.overLast(MONTH_IN_DAYS);
		if (past >= MONTHLY_SEARCHES) {
			await warn({ level: 'used_up', searches: past });
			throw searchesUsedUp();
		}

		async function countIt() {
			await count.add();
			const searches = past + 1;
			if (searches >= WARNING_SEARCHES) {
				await warn({ level: 'running_low', searches });
			}
		}

		let answer: T;
		try {
			answer = await search();
		} catch (error) {
			// A refusal costs nothing. Another failure may have come after the source answered.
			if (isSourceEmpty(error)) {
				await count.refuse();
				await warn({ level: 'source_empty', searches: past });
			} else {
				await countIt();
			}
			throw error;
		}
		await countIt();
		return answer;
	}

	async function isPaused() {
		if ((await count.overLast(MONTH_IN_DAYS)) >= MONTHLY_SEARCHES) {
			return true;
		}
		const refusal = await count.lastRefusal();
		if (refusal && Date.now() - refusal.getTime() < PAUSE) return true;
		return source.isPaused();
	}

	return {
		isPaused,
		bySku: (sku) => counted(() => source.bySku(sku)),
		byBarcode: (barcode) => counted(() => source.byBarcode(barcode)),
		byName: (name) => counted(() => source.byName(name)),
	};
}
