import { attachDatabasePool } from '@vercel/functions';
import { DrizzleQueryError } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { DatabaseError, Pool } from 'pg';

import * as schema from './schema';

export function openDatabase(url: string) {
	const pool = new Pool({ connectionString: url, idleTimeoutMillis: 5000 });
	// The host closes the idle connections when it puts the database to sleep. Unheard, this error stops the process.
	pool.on('error', console.error);
	// On Vercel, keeps the instance awake until its idle connections are closed. Does nothing elsewhere.
	attachDatabasePool(pool);
	return drizzle({ client: pool, schema, casing: 'snake_case' });
}

export type Database = ReturnType<typeof openDatabase>;

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** The name of the constraint that made a query fail, if one did. */
export function violatedConstraint(error: unknown) {
	return error instanceof DrizzleQueryError &&
		error.cause instanceof DatabaseError
		? error.cause.constraint
		: undefined;
}
