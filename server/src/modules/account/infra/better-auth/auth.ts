import { expo } from '@better-auth/expo';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { betterAuth } from 'better-auth/minimal';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import type { IncomingHttpHeaders } from 'node:http';

import type { Database } from '../../../../database/database';
import {
	confirmAddressEmail,
	resetPasswordEmail,
} from '../../../../email/account-emails';
import type { SendEmail } from '../../../../email/send-email';
import { users } from '../schema';
import { accounts, rateLimits, sessions, verifications } from './schema';

/** Apple writes a token for this app only. The same as in app.json. */
const APP_ID = 'app.kicksfolio';

export type GoogleKeys = { clientId: string; clientSecret: string };

const SESSION_LIFETIME_S = 365 * 24 * 60 * 60;

type Settings = {
	database: Database;
	url: string;
	secret: string;
	/** Where the host writes the address of the caller. */
	clientIpHeader: string;
	/** What the database cannot delete with the account. Throwing stops the deletion. */
	beforeDelete: (accountId: string) => Promise<void>;
	sendEmail: SendEmail;
	/** Without them, nobody signs in with Google. */
	google?: GoogleKeys;
};

/** What the server asks of whoever keeps the accounts. */
export function createAuth(settings: Settings) {
	const auth = configure(settings);
	return {
		/** Answers under /api/auth, and reads the body itself. */
		answer: toNodeHandler(auth),
		/** Who has the session of this request, or null. */
		async readAccount(req: { headers: IncomingHttpHeaders }) {
			const session = await auth.api.getSession({
				headers: fromNodeHeaders(req.headers),
			});
			return session && { id: session.user.id };
		},
	};
}

function configure({
	database,
	url,
	secret,
	clientIpHeader,
	beforeDelete,
	sendEmail,
	google,
}: Settings) {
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
		// Counted from the last day it was used. The app has no reason to ask again.
		// Without `freshAge`, deleting an account would need a session of less than a day.
		session: { expiresIn: SESSION_LIFETIME_S, freshAge: 0 },
		emailAndPassword: {
			enabled: true,
			sendResetPassword: ({ user, url: link }, request) =>
				sendEmail({
					to: user.email,
					...resetPasswordEmail(link, request),
				}),
			// Whoever knew the old password is signed out.
			revokeSessionsOnPasswordReset: true,
		},
		// Nothing waits for it, but Google and Apple only join an account whose address is confirmed.
		emailVerification: {
			sendOnSignUp: true,
			sendVerificationEmail: ({ user, url: link }, request) =>
				sendEmail({
					to: user.email,
					...confirmAddressEmail(link, request),
				}),
		},
		// Google opens a page in the browser. The app gets the token of Apple by itself.
		socialProviders: {
			apple: { clientId: APP_ID },
			...(google && { google }),
		},
		account: { encryptOAuthTokens: true },
		// Gives the session of the browser back to the app.
		plugins: [expo()],
		// Checks the password when it is given. The app asks to confirm, for Google and Apple too.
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
			// Said out loud, because Better Auth skips this check in tests.
			disableOriginCheck: false,
			database: { generateId: 'uuid' },
			ipAddress: { ipAddressHeaders: [clientIpHeader] },
		},
		telemetry: { enabled: false },
	});
}
