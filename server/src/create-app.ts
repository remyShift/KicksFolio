import express from 'express';

import { routeNotFound, sendError } from './http/errors';
import { createRouter, type ReadAccount, type Route } from './http/route';

type Dependencies = {
	routes: Route[];
	readAccount: ReadAccount;
};

export function createApp({ routes, readAccount }: Dependencies) {
	const app = express();

	app.disable('x-powered-by');
	app.use(express.json());
	app.use('/v1', createRouter(routes, readAccount));
	app.use(routeNotFound);
	app.use(sendError);

	return app;
}
