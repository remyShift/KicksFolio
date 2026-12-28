import { z } from 'zod';

const variables = z
	.object({
		PORT: z.coerce.number().default(3000),
		DATABASE_URL: z.url(),
		/** Where the app reaches this server. */
		BETTER_AUTH_URL: z.url(),
		/** Where our pictures are served, without a slash at the end. */
		FILES_URL: z.url().regex(/[^/]$/),
		/** Signs the sessions: changing it signs everyone out. */
		BETTER_AUTH_SECRET: z.string().min(32),
		/** The list of products of KicksDB. Without its key, only the catalogue is searched. */
		KICKSDB_URL: z.url().optional(),
		KICKSDB_API_KEY: z.string().optional(),
		/** Keeps the pictures in Vercel Blob. */
		BLOB_READ_WRITE_TOKEN: z.string().optional(),
		/** Or in a folder, to work locally: this server then serves it under /files. */
		FILES_FOLDER: z.string().optional(),
	})
	// No default: on Vercel, a folder would lose the pictures without a word.
	.refine(
		({ BLOB_READ_WRITE_TOKEN, FILES_FOLDER }) =>
			Boolean(BLOB_READ_WRITE_TOKEN) !== Boolean(FILES_FOLDER),
		'Set either BLOB_READ_WRITE_TOKEN or FILES_FOLDER.'
	)
	.refine(
		({ KICKSDB_URL, KICKSDB_API_KEY }) =>
			Boolean(KICKSDB_URL) === Boolean(KICKSDB_API_KEY),
		'Set both KICKSDB_URL and KICKSDB_API_KEY, or neither.'
	);

/** Throws when a variable is missing, so that the server does not start without it. */
export function readConfig(environment: NodeJS.ProcessEnv) {
	return variables.parse(environment);
}
