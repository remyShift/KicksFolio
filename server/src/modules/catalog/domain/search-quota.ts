import { BusinessError } from '../../../kernel/business-error';
import type { CountWithin, Limit } from '../../../kernel/limit';
import { searchesUsedUp, type SneakerCalls } from './sneaker-source';

/**
 * The free plan of the source gives 500 credits a month, and a call costs 0.6 at most,
 * whatever the number of sneakers. The rest covers simultaneous calls.
 */
export const MONTHLY_CALLS = 800;

/** Of the calls of the month. The owner hears of each, to decide before the searches stop. */
export const WARNING_PERCENTS = [50, 75, 80, 90, 95] as const;

/** Rather than the calendar month, since the month of the plan can start on any day. */
const MONTH_IN_DAYS = 31;

/** For one account, since everyone shares the searches of the month. */
export const DAILY_SEARCHES: Limit = { calls: 100, seconds: 86_400 };

/** The calls to the source that may have cost credits, day by day. */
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

export type SearchWarning = {
	/** Over the last 31 days. */
	calls: number;
} & (
	| { level: 'running_low'; percent: (typeof WARNING_PERCENTS)[number] }
	/** `used_up` is our own limit, `source_empty` is what the source itself says. */
	| { level: 'used_up' | 'source_empty' }
);

/** Tells the owner of the server, who alone can do something about it. */
export type WarnOwner = (warning: SearchWarning) => Promise<void>;

const DAY = 86_400;

/** Every search would say the same. A stop is said again each day, until someone acts. */
export function withoutRepeating(
	warnOwner: WarnOwner,
	countWithin: CountWithin
): WarnOwner {
	return async (warning) => {
		const [name, days] =
			warning.level === 'running_low'
				? [`${warning.percent}%`, MONTH_IN_DAYS]
				: [warning.level, 1];
		const isFirst = await countWithin(`search limit|${name}`, {
			calls: 1,
			seconds: days * DAY,
		});
		if (isFirst) await warnOwner(warning);
	};
}

/** One that fails does not stop the others. */
export const inEveryWay =
	(ways: WarnOwner[]): WarnOwner =>
	async (warning) => {
		await Promise.all(
			ways.map((warnOwner) => warnOwner(warning).catch(console.error))
		);
	};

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
	calls: SneakerCalls,
	count: SearchCount,
	warnOwner: WarnOwner
): SneakerCalls {
	async function warn(warning: SearchWarning) {
		console.error(
			`[search-limit] ${warning.level}: ${warning.calls} of ${MONTHLY_CALLS} calls`
		);
		await warnOwner(warning).catch(console.error);
	}

	async function counted<T>(call: () => Promise<T>): Promise<T> {
		const past = await count.overLast(MONTH_IN_DAYS);
		if (past >= MONTHLY_CALLS) {
			await warn({ level: 'used_up', calls: past });
			throw searchesUsedUp();
		}

		async function countIt() {
			await count.add();
			const total = past + 1;
			const percent = WARNING_PERCENTS.findLast(
				(one) => total >= (MONTHLY_CALLS * one) / 100
			);
			if (percent) {
				await warn({ level: 'running_low', percent, calls: total });
			}
		}

		let answer: T;
		try {
			answer = await call();
		} catch (error) {
			// A refusal costs nothing. Another failure may have come after the source answered.
			if (isSourceEmpty(error)) {
				await warn({ level: 'source_empty', calls: past });
			} else {
				await countIt();
			}
			throw error;
		}
		await countIt();
		return answer;
	}

	return {
		find: (wanted) => counted(() => calls.find(wanted)),
		byName: (name) => counted(() => calls.byName(name)),
	};
}
