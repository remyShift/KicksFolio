import type { Database } from './database/database';
import type { Files } from './files/files';
import type { Route } from './http/route';
import { accountRoutes } from './modules/account/routes';
import type { KicksDb } from './modules/catalog/kicksdb';
import { catalogRoutes } from './modules/catalog/routes';
import { collectionRoutes } from './modules/collection/routes';
import { sharingRoutes } from './modules/sharing/routes';
import { socialRoutes } from './modules/social/routes';
import type { OpenIssue } from './modules/support/github-issues';
import { supportRoutes } from './modules/support/routes';

const health: Route = {
	method: 'get',
	path: '/health',
	access: 'public',
	// Does not touch the database: anyone could call it to use up its free hours.
	handle: (_req, res) => {
		res.json({ status: 'ok' });
	},
};

/** Every route of the API, except those of Better Auth. The access tests go through this list. */
export function createRoutes(dependencies: {
	database: Database;
	files: Files;
	kicksDb: KicksDb;
	openIssue: OpenIssue;
}): Route[] {
	return [
		health,
		...accountRoutes(dependencies),
		...catalogRoutes(dependencies),
		...collectionRoutes(dependencies),
		...sharingRoutes(dependencies),
		...socialRoutes(dependencies),
		...supportRoutes(dependencies.openIssue),
	];
}
