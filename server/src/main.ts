import { readConfig } from './config';
import { createApp } from './create-app';
import { openDatabase } from './database/database';
import { createBlobFiles, createFolderFiles } from './files/files';
import { createAuth } from './modules/account/auth';
import { createKicksDb, noKicksDb } from './modules/catalog/kicksdb';
import { removePhotosOf } from './modules/collection/photos';
import { createRoutes } from './routes';

const config = readConfig(process.env);
const database = openDatabase(config.DATABASE_URL);
const { FILES_URL, FILES_FOLDER, BLOB_READ_WRITE_TOKEN } = config;
const files = FILES_FOLDER
	? createFolderFiles(FILES_URL, FILES_FOLDER)
	: createBlobFiles(FILES_URL, BLOB_READ_WRITE_TOKEN!);
const kicksDb =
	config.KICKSDB_URL && config.KICKSDB_API_KEY
		? createKicksDb(config.KICKSDB_URL, config.KICKSDB_API_KEY)
		: noKicksDb;
const auth = createAuth({
	database,
	url: config.BETTER_AUTH_URL,
	secret: config.BETTER_AUTH_SECRET,
	beforeDelete: (accountId) => removePhotosOf({ database, files }, accountId),
});

createApp({
	auth,
	database,
	routes: createRoutes({ database, files, kicksDb }),
	filesFolder: FILES_FOLDER,
}).listen(config.PORT);
