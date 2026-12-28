import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema';

export function openDatabase(url: string) {
	const pool = new Pool({ connectionString: url });
	return drizzle({ client: pool, schema, casing: 'snake_case' });
}

export type Database = ReturnType<typeof openDatabase>;
