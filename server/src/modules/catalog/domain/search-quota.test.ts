import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { createMemorySearchCount } from '../infra/memory-search-count';
import {
	DAILY_SEARCHES,
	dailyQuota,
	MONTHLY_SEARCHES,
	withinMonthlyQuota,
} from './search-quota';
import type { SneakerSource } from './sneaker-source';

const answering: SneakerSource = {
	bySku: async () => RUNNER,
	byBarcode: async () => RUNNER,
	byName: async () => [RUNNER],
};

beforeEach(() => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('the monthly quota', () => {
	it('counts every search, up to the limit', async () => {
		const count = createMemorySearchCount([
			{ daysAgo: 30, searches: MONTHLY_SEARCHES - 3 },
		]);
		const source = withinMonthlyQuota(answering, count);

		expect(await source.bySku('TEST01-001')).toEqual(RUNNER);
		expect(await source.byBarcode('0123456789012')).toEqual(RUNNER);
		expect(await source.byName('Nike Test Runner 1')).toEqual([RUNNER]);

		const refused = { reason: 'search_unavailable' };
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

		const source = withinMonthlyQuota(answering, count);

		expect(await source.bySku('TEST01-001')).toEqual(RUNNER);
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
