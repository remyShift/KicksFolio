import { sql } from 'drizzle-orm';

import type { Database } from '../../../database/database';
import { createTestDatabase } from '../../../database/test-database';
import { insertProfile } from '../../../test-items';
import { users } from '../../account/infra/schema';
import { createDrizzleDevices } from './drizzle-devices';
import { createDrizzleInbox } from './drizzle-inbox';
import { itBehavesLikeAnInbox } from './notifications.contract';
import { notifications } from './schema';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

describe('Drizzle notifications', () => {
	itBehavesLikeAnInbox(async () => {
		await database.delete(users);
		return {
			inbox: createDrizzleInbox(database),
			devices: createDrizzleDevices(database),
			ada: await insertProfile(database, 'ada'),
			bob: await insertProfile(database, 'bob'),
			async age(minutes) {
				await database.update(notifications).set({
					createdAt: sql`now() - make_interval(mins => ${minutes}::int)`,
				});
			},
		};
	});
});
