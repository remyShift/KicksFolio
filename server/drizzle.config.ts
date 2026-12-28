import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	dialect: 'postgresql',
	schema: './src/database/schema.ts',
	out: './migrations',
	casing: 'snake_case',
	// Only `db:migrate` connects to a database.
	dbCredentials: { url: process.env.KICKSFOLIO_DATABASE_URL ?? '' },
});
