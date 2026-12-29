import type { SearchCount } from '../domain/search-quota';

/** What every `SearchCount` does. `create` starts from the searches of past days. */
export function itBehavesLikeASearchCount(
	create: (
		past: { daysAgo: number; searches: number }[]
	) => Promise<SearchCount>
) {
	it('starts at zero, then counts one by one', async () => {
		const count = await create([]);
		expect(await count.overLast(31)).toBe(0);

		await count.add();
		await count.add();

		expect(await count.overLast(31)).toBe(2);
	});

	it('adds up the days, today included, without the older ones', async () => {
		const count = await create([
			{ daysAgo: 31, searches: 1000 },
			{ daysAgo: 30, searches: 20 },
			{ daysAgo: 0, searches: 3 },
		]);
		await count.add();

		expect(await count.overLast(31)).toBe(24);
	});

	it('remembers the last time the source refused, without counting it', async () => {
		const count = await create([]);
		expect(await count.lastRefusal()).toBeNull();

		await count.refuse();

		expect(
			Date.now() - (await count.lastRefusal())!.getTime()
		).toBeLessThan(60_000);
		expect(await count.overLast(31)).toBe(0);

		await count.add();
		await count.refuse();
		expect(await count.overLast(31)).toBe(1);
	});
}
