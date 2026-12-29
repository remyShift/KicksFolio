import type { Database } from '../../../database/database';
import { createTestDatabase } from '../../../database/test-database';
import { insertAccount, insertProfile } from '../../../test-items';
import { createDrizzleFollows } from './drizzle-follows';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

it('keeps who follows whom', async () => {
	const follows = createDrizzleFollows(database);
	const ada = await insertProfile(database, 'ada');
	const bob = await insertProfile(database, 'bob');

	expect(await follows.add(ada, bob)).toBe(true);
	expect(await follows.add(ada, bob)).toBe(false);
	expect(await follows.followersOf(bob)).toEqual([ada]);
	expect(await follows.followersOf(ada)).toEqual([]);

	await follows.remove(ada, bob);
	await follows.remove(ada, bob);
	expect(await follows.followersOf(bob)).toEqual([]);
});

it('refuses someone who does not exist, or has no username yet', async () => {
	const follows = createDrizzleFollows(database);
	const cleo = await insertProfile(database, 'cleo');
	const nameless = await insertAccount(database);

	await expect(follows.add(cleo, cleo)).rejects.toMatchObject({
		reason: 'invalid',
	});
	await expect(follows.add(cleo, crypto.randomUUID())).rejects.toMatchObject({
		reason: 'not_found',
		message: 'No such collector.',
	});
	await expect(follows.add(nameless, cleo)).rejects.toMatchObject({
		reason: 'not_found',
		message: 'Choose a username first.',
	});
});
