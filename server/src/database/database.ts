import { DrizzleQueryError } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { DatabaseError, Pool } from 'pg';

import * as schema from './schema';

export function openDatabase(url: string) {
	const pool = new Pool({ connectionString: url });
	return drizzle({ client: pool, schema, casing: 'snake_case' });
}

export type Database = ReturnType<typeof openDatabase>;

/** The name of the constraint that made a query fail, if one did. */
export function violatedConstraint(error: unknown) {
	return error instanceof DrizzleQueryError &&
		error.cause instanceof DatabaseError
		? error.cause.constraint
		: undefined;
}
