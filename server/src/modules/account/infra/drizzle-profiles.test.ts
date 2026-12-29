import type { Database } from '../../../database/database';
import { createTestDatabase } from '../../../database/test-database';
import { createTestFiles } from '../../../test-api';
import { insertAccount, insertProfile } from '../../../test-items';
import { createDrizzleProfiles } from './drizzle-profiles';

const PROFILE = {
	username: 'Cleo',
	size: 8.5,
	sizeUnit: 'US',
	instagramUsername: null,
	isInstagramVisible: false,
} as const;

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

const create = () =>
	createDrizzleProfiles({ database, files: createTestFiles() });

it('gives a username to one account, whatever its capitals', async () => {
	const profiles = create();
	await insertProfile(database, 'ada');
	const cleo = await insertAccount(database);

	expect(await profiles.isTaken('ADA')).toBe(true);
	expect(await profiles.isTaken('cleo')).toBe(false);
	await expect(
		profiles.save(cleo, { ...PROFILE, username: 'Ada' })
	).rejects.toMatchObject({ reason: 'username_taken' });

	expect(await profiles.save(cleo, PROFILE)).toEqual({
		...PROFILE,
		pictureUrl: null,
	});
	expect(await profiles.isTaken('cleo')).toBe(true);
});

it('gives the picture that the new one replaces', async () => {
	const profiles = create();
	const bob = await insertProfile(database, 'bob');
	const nameless = await insertAccount(database);

	expect(await profiles.pictureOf(bob)).toBeNull();
	expect(await profiles.changePicture(bob, 'one.png')).toBeNull();
	expect(await profiles.pictureOf(bob)).toBe('one.png');
	expect(await profiles.changePicture(bob, null)).toBe('one.png');

	expect(await profiles.pictureOf(nameless)).toBeNull();
	await expect(
		profiles.changePicture(nameless, 'two.png')
	).rejects.toMatchObject({ reason: 'not_found' });
});
