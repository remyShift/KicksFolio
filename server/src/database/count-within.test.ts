import { createCountWithin } from './count-within';
import type { Database } from './database';
import { callCounts } from './schema';
import { createTestDatabase } from './test-database';

const TWICE = { calls: 2, seconds: 60 };

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

beforeEach(async () => {
	vi.useRealTimers();
	await database.delete(callCounts);
});

const later = (seconds: number) =>
	vi.useFakeTimers({ now: Date.now() + seconds * 1000, toFake: ['Date'] });

it('counts each key by itself, even when the calls are simultaneous', async () => {
	const countWithin = createCountWithin(database);

	const mine = await Promise.all(
		[1, 2, 3].map(() => countWithin('mine', TWICE))
	);

	expect(mine.filter(Boolean)).toHaveLength(2);
	expect(await countWithin('theirs', TWICE)).toBe(true);
});

it('keeps counting until the time has passed, then starts again', async () => {
	const countWithin = createCountWithin(database);
	await countWithin('mine', TWICE);
	await countWithin('mine', TWICE);

	later(50);
	expect(await countWithin('mine', TWICE)).toBe(false);
	later(20);
	expect(await countWithin('mine', TWICE)).toBe(true);
});

// A key can hold the address of a caller.
it('forgets the counters whose time has passed', async () => {
	const countWithin = createCountWithin(database);
	await countWithin('short', TWICE);
	await countWithin('long', { calls: 2, seconds: 3600 });

	later(61);
	await countWithin('new', TWICE);

	const keys = await database
		.select({ key: callCounts.key })
		.from(callCounts);
	expect(keys.map(({ key }) => key).sort()).toEqual(['long', 'new']);
});
