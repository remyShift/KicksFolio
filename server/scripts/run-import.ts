import { Pool } from 'pg';
import { z } from 'zod';

import { openDatabase } from '../src/database/database';
import { importFromSupabase } from './import-supabase';

const settings = z
	.object({
		SOURCE_DATABASE_URL: z.url(),
		KICKSFOLIO_DATABASE_URL: z.url(),
		SOURCE_EMAIL: z.email(),
		TARGET_EMAIL: z.email(),
	})
	.parse(process.env);

const source = new Pool({
	connectionString: settings.SOURCE_DATABASE_URL,
	// The old database is only read, whatever this script becomes.
	options: '-c default_transaction_read_only=on',
});
const target = openDatabase(settings.KICKSFOLIO_DATABASE_URL);

try {
	const imported = await importFromSupabase(source, target, {
		from: settings.SOURCE_EMAIL,
		to: settings.TARGET_EMAIL,
	});
	console.log('Imported:', imported);
} finally {
	await source.end();
	await target.$client.end();
}
