import type { Database } from '../database/database';
import type { Files } from '../files/files';
import type { Route } from '../http/route';
import { accountRoutes } from '../modules/account/routes';
import type { KicksDb } from '../modules/catalog/kicksdb';
import { catalogRoutes } from '../modules/catalog/routes';
import { collectionRoutes } from '../modules/collection/routes';
import type { SendPush } from '../modules/notifications/expo-push';
import { createNotifier } from '../modules/notifications/notifier';
import { notificationRoutes } from '../modules/notifications/routes';
import { sharePageRoute, sharingRoutes } from '../modules/sharing/routes';
import { socialRoutes } from '../modules/social/routes';
import { supportRoutes } from '../modules/support';
import type { OpenIssue } from '../modules/support/domain/bug-report';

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
	sendPush: SendPush;
}): Route[] {
	const notifier = createNotifier(dependencies);

	return [
		health,
		...accountRoutes(dependencies),
		...catalogRoutes(dependencies),
		...collectionRoutes({ ...dependencies, notifier }),
		...sharingRoutes(dependencies),
		...socialRoutes({ ...dependencies, notifier }),
		...notificationRoutes(dependencies),
		...supportRoutes(dependencies.openIssue),
	];
}

/** What a browser opens, outside /v1. Everyone can read them. */
export const createPages = (dependencies: {
	database: Database;
	files: Files;
}): Route[] => [sharePageRoute(dependencies)];
