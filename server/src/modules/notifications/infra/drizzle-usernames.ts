import { eq } from 'drizzle-orm';

import type { Database } from '../../../database/database';
import { profiles } from '../../account/infra/schema';

export const readUsernameIn =
	(database: Database) =>
	async (accountId: string): Promise<string | null> => {
		const [profile] = await database
			.select({ username: profiles.username })
			.from(profiles)
			.where(eq(profiles.userId, accountId));
		return profile?.username ?? null;
	};
