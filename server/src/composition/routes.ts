import type { Database } from '../database/database';
import type { Route } from '../http/route';
import type { Files } from '../kernel/files';
import type { CountWithin } from '../kernel/limit';
import { accountRoutes } from '../modules/account/routes';
import {
	completeReference,
	dailyQuota,
	searchReferenceRoute,
	type SneakerSource,
} from '../modules/catalog';
import { createDrizzleReferences } from '../modules/catalog/infra/drizzle-references';
import {
	addWishRoute,
	listItemsRoute,
	listWishesRoute,
	receivePhotoRoute,
	removeItemRoute,
	removeWishRoute,
	saveItemRoutes,
} from '../modules/collection';
import { createDrizzleItems } from '../modules/collection/infra/drizzle-items';
import { createDrizzlePhotos } from '../modules/collection/infra/drizzle-photos';
import { createDrizzleWishes } from '../modules/collection/infra/drizzle-wishes';
import {
	chooseNotificationsRoutes,
	createNotifier,
	readNotificationsRoutes,
	registerDeviceRoutes,
	type SendPush,
} from '../modules/notifications';
import { createDrizzleDevices } from '../modules/notifications/infra/drizzle-devices';
import { createDrizzleInbox } from '../modules/notifications/infra/drizzle-inbox';
import { readUsernameIn } from '../modules/notifications/infra/drizzle-usernames';
import { sharePageRoute, sharingRoutes } from '../modules/sharing/routes';
import { readFollowersIn } from '../modules/social/infra/drizzle-followers';
import { socialRoutes } from '../modules/social/routes';
import { type OpenIssue, supportRoutes } from '../modules/support';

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
	source: SneakerSource;
	countWithin: CountWithin;
	openIssue: OpenIssue;
	sendPush: SendPush;
}): Route[] {
	const { database, files, source, countWithin } = dependencies;
	const inbox = createDrizzleInbox(database);
	const devices = createDrizzleDevices(database);
	const notifier = createNotifier({
		inbox,
		devices,
		sendPush: dependencies.sendPush,
		followersOf: readFollowersIn(database),
		usernameOf: readUsernameIn(database),
	});
	const references = createDrizzleReferences(dependencies);
	const maySearch = dailyQuota(countWithin);
	const catalog = { references, source, maySearch };
	const complete = completeReference(catalog);
	const wishes = createDrizzleWishes(dependencies);
	const items = createDrizzleItems(dependencies);

	return [
		health,
		...accountRoutes(dependencies),
		searchReferenceRoute(catalog),
		listItemsRoute(items),
		...saveItemRoutes({
			// The item, its photos and its new reference: one transaction.
			together: (work) =>
				database.transaction((transaction) =>
					work({
						items: createDrizzleItems({
							database: transaction,
							files,
						}),
						photos: createDrizzlePhotos(transaction),
						references: createDrizzleReferences({
							database: transaction,
							files,
						}),
					})
				),
			files,
			tellFollowers: notifier.itemAdded,
		}),
		removeItemRoute({ items, files }),
		receivePhotoRoute({ photos: createDrizzlePhotos(database), files }),
		listWishesRoute(wishes),
		addWishRoute({ wishes, complete }),
		removeWishRoute(wishes),
		...sharingRoutes({ ...dependencies, items }),
		...socialRoutes({ ...dependencies, items, notifier }),
		...readNotificationsRoutes(inbox),
		...chooseNotificationsRoutes(inbox),
		...registerDeviceRoutes(devices),
		...supportRoutes(dependencies.openIssue),
	];
}

/** What a browser opens, outside /v1. Everyone can read them. */
export const createPages = (dependencies: {
	database: Database;
	files: Files;
}): Route[] => [
	sharePageRoute({
		...dependencies,
		items: createDrizzleItems(dependencies),
	}),
];
