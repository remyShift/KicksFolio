import { z } from 'zod';

const variables = z.object({
	PORT: z.coerce.number().default(3000),
	DATABASE_URL: z.url(),
	/** Where the app reaches this server. */
	BETTER_AUTH_URL: z.url(),
	/** Signs the sessions: changing it signs everyone out. */
	BETTER_AUTH_SECRET: z.string().min(32),
});

/** Throws when a variable is missing, so that the server does not start without it. */
export function readConfig(environment: NodeJS.ProcessEnv) {
	return variables.parse(environment);
}
