import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import type { CountWithin } from '../../../kernel/limit';
import { createMemorySearchCount } from '../infra/memory-search-count';
import {
	DAILY_SEARCHES,
	dailyQuota,
	inBackground,
	inEveryWay,
	MONTHLY_CALLS,
	type WarnOwner,
	withinMonthlyQuota,
	withoutRepeating,
} from './search-quota';
import { searchesUsedUp, type SneakerCalls } from './sneaker-source';

const SOURCED = { ...RUNNER, barcodes: [] };

const WANTED = [{ sku: 'TEST01-001' }];

const answering: SneakerCalls = {
	find: async (wanted) => wanted.map(() => SOURCED),
	byName: async () => [RUNNER],
};

const warnOwner = vi.fn<WarnOwner>();

beforeEach(() => {
	warnOwner.mockReset().mockResolvedValue(undefined);
	vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('the monthly quota', () => {
	it('counts every call up to the limit, whatever the number of sneakers', async () => {
		const count = createMemorySearchCount([
			{ daysAgo: 30, searches: MONTHLY_CALLS - 2 },
		]);
		const calls = withinMonthlyQuota(answering, count, warnOwner);

		expect(
			await calls.find([{ sku: 'TEST01-001' }, { sku: 'TEST01-002' }])
		).toEqual([SOURCED, SOURCED]);
		expect(await calls.byName('Nike Test Runner 1')).toEqual([RUNNER]);

		const refused = { reason: 'searches_used_up' };
		await expect(calls.find(WANTED)).rejects.toMatchObject(refused);
		await expect(calls.byName('Nike Test Runner 1')).rejects.toMatchObject(
			refused
		);
	});

	it('forgets the calls of 31 days ago and more', async () => {
		const count = createMemorySearchCount([
			{ daysAgo: 31, searches: MONTHLY_CALLS },
		]);

		const calls = withinMonthlyQuota(answering, count, warnOwner);

		expect(await calls.find(WANTED)).toEqual([SOURCED]);
	});

	it.each([
		[
			'not a call that the source refused, since it cost nothing',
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
			find: async () => {
				throw error;
			},
		};
		const calls = withinMonthlyQuota(failing, count, warnOwner);

		await expect(calls.find(WANTED)).rejects.toBe(error);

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

	it('hears nothing before half of the calls are used', async () => {
		await after(MONTHLY_CALLS / 2 - 2).find(WANTED);

		expect(warnOwner).not.toHaveBeenCalled();
	});

	it.each([
		[399, 50],
		[598, 50],
		[599, 75],
		[639, 80],
		[719, 90],
		[759, 95],
		[798, 95],
	])(
		'after %i calls, hears of %i percent at the next one, which still answers',
		async (past, percent) => {
			expect(await after(past).find(WANTED)).toEqual([SOURCED]);

			expect(warnOwner).toHaveBeenCalledExactlyOnceWith({
				level: 'running_low',
				percent,
				calls: past + 1,
			});
		}
	);

	it('knows when our limit stops the searches', async () => {
		await expect(after(MONTHLY_CALLS).find(WANTED)).rejects.toThrow();

		expect(warnOwner).toHaveBeenCalledExactlyOnceWith({
			level: 'used_up',
			calls: MONTHLY_CALLS,
		});
	});

	it('knows when the source itself has no more, before our limit', async () => {
		const source = {
			...answering,
			find: async () => {
				throw searchesUsedUp();
			},
		};

		await expect(after(3, source).find(WANTED)).rejects.toThrow();

		expect(warnOwner).toHaveBeenCalledExactlyOnceWith({
			level: 'source_empty',
			calls: 3,
		});
	});

	it('never makes a search fail', async () => {
		warnOwner.mockRejectedValue(new Error('GitHub is down'));

		expect(await after(MONTHLY_CALLS / 2).find(WANTED)).toEqual([SOURCED]);
	});

	it('is warned after the answer, which does not wait', async () => {
		let end = () => {};
		warnOwner.mockReturnValue(new Promise((resolve) => (end = resolve)));
		const waitUntil = vi.fn<(work: Promise<unknown>) => void>();
		const calls = withinMonthlyQuota(
			answering,
			createMemorySearchCount([
				{ daysAgo: 0, searches: MONTHLY_CALLS / 2 },
			]),
			inBackground(warnOwner, waitUntil)
		);

		expect(await calls.find(WANTED)).toEqual([SOURCED]);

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
		)({ level: 'running_low', percent: 80, calls: 480 });

		await expect(waitUntil.mock.calls[0]![0]).resolves.toBeUndefined();
	});

	it('still gets the email when GitHub is down', async () => {
		const email = vi.fn<WarnOwner>(async () => {});
		warnOwner.mockRejectedValue(new Error('GitHub is down'));

		await inEveryWay([warnOwner, email])({ level: 'used_up', calls: 800 });

		expect(email).toHaveBeenCalledOnce();
	});

	it('hears of each percentage once in 31 days, and of a stop once a day', async () => {
		const seen = new Set<string>();
		const countWithin = vi.fn<CountWithin>(async (key) => {
			const isFirst = !seen.has(key);
			seen.add(key);
			return isFirst;
		});
		const warn = withoutRepeating(warnOwner, countWithin);

		await warn({ level: 'running_low', percent: 50, calls: 400 });
		await warn({ level: 'running_low', percent: 50, calls: 401 });
		await warn({ level: 'running_low', percent: 75, calls: 600 });
		await warn({ level: 'used_up', calls: 800 });
		await warn({ level: 'used_up', calls: 800 });

		expect(warnOwner.mock.calls.map(([{ calls }]) => calls)).toEqual([
			400, 600, 800,
		]);
		const days = countWithin.mock.calls.map(
			([, { seconds }]) => seconds / 86_400
		);
		expect(days).toEqual([31, 31, 31, 1, 1]);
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
