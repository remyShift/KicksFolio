import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { createMemorySearchCount } from '../infra/memory-search-count';
import {
	DAILY_SEARCHES,
	dailyQuota,
	inBackground,
	MONTHLY_SEARCHES,
	oncePerDay,
	WARNING_SEARCHES,
	type WarnOwner,
	withinMonthlyQuota,
} from './search-quota';
import { searchesUsedUp, type SneakerSource } from './sneaker-source';

const SOURCED = { ...RUNNER, barcodes: [] };

const answering: SneakerSource = {
	bySku: async () => SOURCED,
	byBarcode: async () => SOURCED,
	byName: async () => [RUNNER],
	isPaused: async () => false,
};

const warnOwner = vi.fn<WarnOwner>();

beforeEach(() => {
	warnOwner.mockReset().mockResolvedValue(undefined);
	vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('the monthly quota', () => {
	it('counts every search, up to the limit', async () => {
		const count = createMemorySearchCount([
			{ daysAgo: 30, searches: MONTHLY_SEARCHES - 3 },
		]);
		const source = withinMonthlyQuota(answering, count, warnOwner);

		expect(await source.bySku('TEST01-001')).toEqual(SOURCED);
		expect(await source.byBarcode('0123456789012')).toEqual(SOURCED);
		expect(await source.byName('Nike Test Runner 1')).toEqual([RUNNER]);

		const refused = { reason: 'searches_used_up' };
		await expect(source.bySku('TEST01-001')).rejects.toMatchObject(refused);
		await expect(source.byBarcode('0123456789012')).rejects.toMatchObject(
			refused
		);
		await expect(source.byName('Nike Test Runner 1')).rejects.toMatchObject(
			refused
		);
	});

	it('forgets the searches of 31 days ago and more', async () => {
		const count = createMemorySearchCount([
			{ daysAgo: 31, searches: MONTHLY_SEARCHES },
		]);

		const source = withinMonthlyQuota(answering, count, warnOwner);

		expect(await source.bySku('TEST01-001')).toEqual(SOURCED);
	});

	it.each([
		[
			'not a search that the source refused, since it cost nothing',
			searchesUsedUp(),
			0,
		],
		[
			'one that failed, since it may have cost something',
			new Error('timeout'),
			1,
		],
	])('counts %s', async (_, error, expected) => {
		const count = createMemorySearchCount();
		const failing = {
			...answering,
			bySku: async () => {
				throw error;
			},
		};
		const source = withinMonthlyQuota(failing, count, warnOwner);

		await expect(source.bySku('TEST01-001')).rejects.toBe(error);

		expect(await count.overLast(31)).toBe(expected);
	});
});

describe('the owner', () => {
	const after = (searches: number, source = answering) =>
		withinMonthlyQuota(
			source,
			createMemorySearchCount([{ daysAgo: 0, searches }]),
			warnOwner
		);

	it('hears nothing while there are many searches left', async () => {
		await after(WARNING_SEARCHES - 2).bySku('TEST01-001');

		expect(warnOwner).not.toHaveBeenCalled();
	});

	it('is warned before the end, and the search still answers', async () => {
		expect(await after(WARNING_SEARCHES - 1).bySku('TEST01-001')).toEqual(
			SOURCED
		);

		expect(warnOwner).toHaveBeenCalledExactlyOnceWith({
			level: 'running_low',
			searches: WARNING_SEARCHES,
		});
	});

	it('knows when our limit stops the searches', async () => {
		await expect(
			after(MONTHLY_SEARCHES).bySku('TEST01-001')
		).rejects.toThrow();

		expect(warnOwner).toHaveBeenCalledExactlyOnceWith({
			level: 'used_up',
			searches: MONTHLY_SEARCHES,
		});
	});

	it('knows when the source itself has no more, before our limit', async () => {
		const source = {
			...answering,
			bySku: async () => {
				throw searchesUsedUp();
			},
		};

		await expect(after(3, source).bySku('TEST01-001')).rejects.toThrow();

		expect(warnOwner).toHaveBeenCalledExactlyOnceWith({
			level: 'source_empty',
			searches: 3,
		});
	});

	it('never makes a search fail', async () => {
		warnOwner.mockRejectedValue(new Error('GitHub is down'));

		expect(await after(WARNING_SEARCHES).bySku('TEST01-001')).toEqual(
			SOURCED
		);
	});

	it('is warned after the answer, which does not wait', async () => {
		let end = () => {};
		warnOwner.mockReturnValue(new Promise((resolve) => (end = resolve)));
		const waitUntil = vi.fn<(work: Promise<unknown>) => void>();
		const source = withinMonthlyQuota(
			answering,
			createMemorySearchCount([
				{ daysAgo: 0, searches: WARNING_SEARCHES },
			]),
			inBackground(warnOwner, waitUntil)
		);

		expect(await source.bySku('TEST01-001')).toEqual(SOURCED);

		expect(waitUntil).toHaveBeenCalledOnce();
		end();
		await waitUntil.mock.calls[0]![0];
	});

	it('breaks nothing when the warning fails after the answer', async () => {
		warnOwner.mockRejectedValue(new Error('GitHub is down'));
		const waitUntil = vi.fn<(work: Promise<unknown>) => void>();

		await inBackground(
			warnOwner,
			waitUntil
		)({ level: 'running_low', searches: 480 });

		await expect(waitUntil.mock.calls[0]![0]).resolves.toBeUndefined();
	});

	it('is warned once a day of each level', async () => {
		const seen = new Set<string>();
		const countWithin = vi.fn(async (key: string) => {
			const isFirst = !seen.has(key);
			seen.add(key);
			return isFirst;
		});
		const warn = oncePerDay(warnOwner, countWithin);

		await warn({ level: 'running_low', searches: 480 });
		await warn({ level: 'running_low', searches: 481 });
		await warn({ level: 'used_up', searches: 600 });

		expect(warnOwner.mock.calls.map(([{ searches }]) => searches)).toEqual([
			480, 600,
		]);
		expect(countWithin).toHaveBeenCalledWith(expect.any(String), {
			calls: 1,
			seconds: 86_400,
		});
	});
});

describe('the pause', () => {
	const empty = {
		...answering,
		bySku: async () => {
			throw searchesUsedUp();
		},
	};
	afterEach(() => vi.useRealTimers());

	it('starts when our limit is reached', async () => {
		const isPausedAfter = (searches: number) =>
			withinMonthlyQuota(
				answering,
				createMemorySearchCount([{ daysAgo: 0, searches }]),
				warnOwner
			).isPaused();

		expect(await isPausedAfter(MONTHLY_SEARCHES - 1)).toBe(false);
		expect(await isPausedAfter(MONTHLY_SEARCHES)).toBe(true);
		expect(warnOwner).not.toHaveBeenCalled();
	});

	it('starts when the source has no more credits, for an hour', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		const source = withinMonthlyQuota(
			empty,
			createMemorySearchCount(),
			warnOwner
		);
		expect(await source.isPaused()).toBe(false);

		await expect(source.bySku('TEST01-001')).rejects.toThrow();

		expect(await source.isPaused()).toBe(true);
		vi.setSystemTime(Date.now() + 61 * 60_000);
		expect(await source.isPaused()).toBe(false);
	});

	it('comes from the source too', async () => {
		const source = withinMonthlyQuota(
			{ ...answering, isPaused: async () => true },
			createMemorySearchCount(),
			warnOwner
		);

		expect(await source.isPaused()).toBe(true);
	});
});

describe('the daily quota', () => {
	it('counts the searches of each account apart', async () => {
		const countWithin = vi.fn().mockResolvedValue(true);
		const maySearch = dailyQuota(countWithin);

		expect(await maySearch('ada')).toBe(true);
		countWithin.mockResolvedValue(false);
		expect(await maySearch('bob')).toBe(false);

		const [[ada, limit], [bob]] = countWithin.mock.calls as [
			[string, unknown],
			[string, unknown],
		];
		expect(limit).toEqual(DAILY_SEARCHES);
		expect(ada).not.toBe(bob);
	});
});
