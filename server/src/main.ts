import { readConfig } from './config';
import { createApp } from './create-app';
import { openDatabase } from './database/database';
import { createAuth } from './modules/account/auth';
import { createRoutes } from './routes';

const config = readConfig(process.env);
const database = openDatabase(config.DATABASE_URL);
const auth = createAuth({
	database,
	url: config.BETTER_AUTH_URL,
	secret: config.BETTER_AUTH_SECRET,
});

createApp({
	auth,
	database,
	routes: createRoutes(database, config.FILES_URL),
}).listen(config.PORT);
