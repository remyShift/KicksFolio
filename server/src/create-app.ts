import express, { type RequestHandler } from 'express';

import { routeNotFound, sendError } from './http/errors';
import { countCallsWith } from './http/rate-limit';
import { createRouter, type ReadAccount, type Route } from './http/route';
import type { CountWithin } from './kernel/limit';

type Dependencies = {
	auth: {
		/** Everything under /api/auth: signing up, in and out, and deleting the account. */
		answer: RequestHandler;
		readAccount: ReadAccount;
	};
	countWithin: CountWithin;
	/** Under /v1. */
	routes: Route[];
	pages: Route[];
	/** To serve under /files, when the pictures are not elsewhere. */
	filesFolder?: string;
};

export function createApp({
	auth,
	countWithin,
	routes,
	pages,
	filesFolder,
}: Dependencies) {
	const app = express();

	app.disable('x-powered-by');
	// Before express.json(): it reads the body itself.
	app.all('/api/auth/*splat', auth.answer);
	app.use(express.json());
	const access = {
		readAccount: auth.readAccount,
		countCall: countCallsWith(countWithin),
	};
	app.use('/v1', createRouter(routes, access));
	app.use(createRouter(pages, access));
	if (filesFolder) app.use('/files', express.static(filesFolder));
	app.use(routeNotFound);
	app.use(sendError);

	return app;
}
