import { z } from 'zod';

import { openDatabase } from '../src/database/database';
import { createBlobFiles, createFolderFiles } from '../src/files/files';
import { importFiles } from './import-files';

const settings = z
	.object({
		SOURCE_FILES: z.string(),
		KICKSFOLIO_DATABASE_URL: z.url(),
		FILES_URL: z.url().regex(/[^/]$/),
		BLOB_STORE_ID: z.string().optional(),
		FILES_FOLDER: z.string().optional(),
	})
	.parse(process.env);

const { FILES_URL, BLOB_STORE_ID, FILES_FOLDER } = settings;
if (Boolean(BLOB_STORE_ID) === Boolean(FILES_FOLDER)) {
	throw new Error('Set either BLOB_STORE_ID or FILES_FOLDER.');
}
const files = BLOB_STORE_ID
	? createBlobFiles(FILES_URL, BLOB_STORE_ID)
	: createFolderFiles(FILES_URL, FILES_FOLDER!);
const target = openDatabase(settings.KICKSFOLIO_DATABASE_URL);

try {
	const imported = await importFiles(target, files, settings.SOURCE_FILES);
	console.log('Imported:', imported);
} finally {
	await target.$client.end();
}
