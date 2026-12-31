import { z } from 'zod';

const variables = z
	.object({
		PORT: z.coerce.number().default(3000),
		KICKSFOLIO_DATABASE_URL: z.url(),
		/** Where the app reaches this server. */
		BETTER_AUTH_URL: z.url(),
		/** Where our pictures are served, without a slash at the end. */
		FILES_URL: z.url().regex(/[^/]$/),
		/** Signs the sessions: changing it signs everyone out. */
		BETTER_AUTH_SECRET: z.string().min(32),
		/** Without it, only the catalogue is searched. */
		PCKT_API_KEY: z.string().optional(),
		/** `recorded` searches a few invented sneakers instead, for a server of test. */
		SNEAKER_SOURCE: z.enum(['recorded']).optional(),
		/** Opens the bug reports, and the end of the searches, as issues. It must only have access to the issues of the repository. */
		GITHUB_ISSUES_TOKEN: z.string().optional(),
		/** Sends the emails, from an address of a domain verified at Resend. */
		RESEND_API_KEY: z.string().optional(),
		EMAIL_FROM: z.string().optional(),
		/** Lets people sign in with Google. */
		GOOGLE_CLIENT_ID: z.string().optional(),
		GOOGLE_CLIENT_SECRET: z.string().optional(),
		/** Keeps the pictures in Vercel Blob. */
		BLOB_STORE_ID: z.string().optional(),
		/** Or in a folder, to work locally: this server then serves it under /files. */
		FILES_FOLDER: z.string().optional(),
	})
	// No default: on Vercel, a folder would lose the pictures without a word.
	.refine(
		({ BLOB_STORE_ID, FILES_FOLDER }) =>
			Boolean(BLOB_STORE_ID) !== Boolean(FILES_FOLDER),
		'Set either BLOB_STORE_ID or FILES_FOLDER.'
	)
	// The key in a server of test would spend the searches of the real one.
	.refine(
		({ SNEAKER_SOURCE, PCKT_API_KEY }) => !(SNEAKER_SOURCE && PCKT_API_KEY),
		'Remove PCKT_API_KEY, or SNEAKER_SOURCE.'
	)
	.refine(
		({ RESEND_API_KEY, EMAIL_FROM }) =>
			Boolean(RESEND_API_KEY) === Boolean(EMAIL_FROM),
		'Set both RESEND_API_KEY and EMAIL_FROM, or neither.'
	)
	.refine(
		({ GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET }) =>
			Boolean(GOOGLE_CLIENT_ID) === Boolean(GOOGLE_CLIENT_SECRET),
		'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither.'
	);

/** Throws when a variable is missing, so that the server does not start without it. */
export function readConfig(environment: NodeJS.ProcessEnv) {
	return variables.parse(environment);
}
