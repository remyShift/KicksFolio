import { toNodeHandler } from 'better-auth/node';
import express from 'express';

import type { Database } from './database/database';
import { routeNotFound, sendError } from './http/errors';
import { countCallsIn } from './http/rate-limit';
import { createRouter, type Route } from './http/route';
import { type Auth, readAccountWith } from './modules/account/auth';

type Dependencies = {
	auth: Auth;
	database: Database;
	/** Under /v1. */
	routes: Route[];
	pages: Route[];
	/** To serve under /files, when the pictures are not elsewhere. */
	filesFolder?: string;
};

export function createApp({
	auth,
	database,
	routes,
	pages,
	filesFolder,
}: Dependencies) {
	const app = express();

	app.disable('x-powered-by');
	// Before express.json(): Better Auth reads the body itself.
	app.all('/api/auth/*splat', toNodeHandler(auth));
	app.use(express.json());
	const access = {
		readAccount: readAccountWith(auth),
		countCall: countCallsIn(database),
	};
	app.use('/v1', createRouter(routes, access));
	app.use(createRouter(pages, access));
	if (filesFolder) app.use('/files', express.static(filesFolder));
	app.use(routeNotFound);
	app.use(sendError);

	return app;
}
