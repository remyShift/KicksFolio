import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { betterAuth } from 'better-auth/minimal';
import { fromNodeHeaders } from 'better-auth/node';

import type { Database } from '../../database/database';
import { CLIENT_IP_HEADER } from '../../http/rate-limit';
import type { ReadAccount } from '../../http/route';
import { accounts, rateLimits, sessions, users, verifications } from './schema';

type Settings = {
	database: Database;
	url: string;
	secret: string;
	/** What the database cannot delete with the account. Throwing stops the deletion. */
	beforeDelete: (accountId: string) => Promise<void>;
};

export function createAuth({ database, url, secret, beforeDelete }: Settings) {
	return betterAuth({
		baseURL: url,
		secret,
		trustedOrigins: ['kicksfolio://'],
		database: drizzleAdapter(database, {
			provider: 'pg',
			transaction: true,
			schema: {
				user: users,
				session: sessions,
				account: accounts,
				verification: verifications,
				rateLimit: rateLimits,
			},
		}),
		emailAndPassword: { enabled: true },
		// Asks for the password, or for a session of less than a day.
		user: {
			deleteUser: {
				enabled: true,
				beforeDelete: ({ id }) => beforeDelete(id),
			},
		},
		rateLimit: {
			enabled: true,
			// Each instance of a serverless function has its own memory.
			storage: 'database',
		},
		advanced: {
			database: { generateId: 'uuid' },
			ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
		},
		telemetry: { enabled: false },
	});
}

export type Auth = ReturnType<typeof createAuth>;

export function readAccountWith(auth: Auth): ReadAccount {
	return async (req) => {
		const session = await auth.api.getSession({
			headers: fromNodeHeaders(req.headers),
		});
		return session && { id: session.user.id };
	};
}
