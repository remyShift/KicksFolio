import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import { afterAll } from 'vitest';

import { type Database, openDatabase } from './database';

const SERVER_URL =
	process.env.TEST_DATABASE_URL ??
	'postgres://postgres:postgres@127.0.0.1:54331/postgres';

const MIGRATIONS = fileURLToPath(new URL('../../migrations', import.meta.url));

const created: { name: string; database: Database }[] = [];

// Runs at the end of each test file that imports this one.
afterAll(async () => {
	for (const { name, database } of created) {
		await database.$client.end();
		await runOnServer(`drop database ${name}`);
	}
});

export async function createEmptyDatabase() {
	const name = `test_${randomUUID().replaceAll('-', '')}`;
	await runOnServer(`create database ${name}`);

	const url = new URL(SERVER_URL);
	url.pathname = name;
	const database = openDatabase(url.href);
	created.push({ name, database });
	return database;
}

export async function createTestDatabase() {
	const database = await createEmptyDatabase();
	await migrate(database, { migrationsFolder: MIGRATIONS });
	return database;
}

async function runOnServer(statement: string) {
	const client = new Client({ connectionString: SERVER_URL });
	await client.connect();
	try {
		await client.query(statement);
	} finally {
		await client.end();
	}
}
