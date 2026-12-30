import type { Database } from '../database/database';
import type { Route } from '../http/route';
import type { Files } from '../kernel/files';
import type { CountWithin } from '../kernel/limit';
import {
	changePictureRoutes,
	checkUsernameRoute,
	readMeRoute,
	saveProfileRoute,
} from '../modules/account';
import { createDrizzleProfiles } from '../modules/account/infra/drizzle-profiles';
import {
	completeReference,
	dailyQuota,
	searchBrandsRoute,
	searchReferenceRoute,
	type SneakerSource,
} from '../modules/catalog';
import { createDrizzleBrands } from '../modules/catalog/infra/drizzle-brands';
import { createDrizzleReferences } from '../modules/catalog/infra/drizzle-references';
import {
	addWishRoute,
	listClothesRoute,
	listItemsRoute,
	listWishesRoute,
	receivePhotoRoute,
	removeItemRoute,
	removeWishRoute,
	saveGarmentRoutes,
	saveItemRoutes,
} from '../modules/collection';
import { createDrizzleClothes } from '../modules/collection/infra/drizzle-clothes';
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
import {
	createLinkRoute,
	openLinkRoute,
	sharePageRoute,
} from '../modules/sharing';
import { createDrizzleShareLinks } from '../modules/sharing/infra/drizzle-share-links';
import {
	followRoutes,
	listFollowedRoute,
	searchCollectorsRoute,
	visitCollectorRoutes,
} from '../modules/social';
import { createDrizzleCollectors } from '../modules/social/infra/drizzle-collectors';
import { createDrizzleFollows } from '../modules/social/infra/drizzle-follows';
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

/** Every route of the API, except those under /api/auth. The access tests go through this list. */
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
	const collectors = createDrizzleCollectors(dependencies);
	const follows = createDrizzleFollows(database);
	const links = createDrizzleShareLinks(dependencies);
	const notifier = createNotifier({
		inbox,
		devices,
		sendPush: dependencies.sendPush,
		followersOf: follows.followersOf,
		usernameOf: readUsernameIn(database),
	});
	const profiles = createDrizzleProfiles(dependencies);
	const references = createDrizzleReferences(dependencies);
	const maySearch = dailyQuota(countWithin);
	const catalog = { references, source, maySearch };
	const complete = completeReference(catalog);
	const wishes = createDrizzleWishes(dependencies);
	const items = createDrizzleItems(dependencies);

	return [
		health,
		readMeRoute(profiles),
		saveProfileRoute(profiles),
		...changePictureRoutes({ profiles, files }),
		checkUsernameRoute(profiles),
		searchReferenceRoute(catalog),
		searchBrandsRoute(createDrizzleBrands(database)),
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
		listClothesRoute(createDrizzleClothes(dependencies)),
		...saveGarmentRoutes({
			together: (work) =>
				database.transaction((transaction) =>
					work({
						clothes: createDrizzleClothes({
							database: transaction,
							files,
						}),
						photos: createDrizzlePhotos(transaction),
					})
				),
			files,
			brands: createDrizzleBrands(database),
		}),
		removeItemRoute({ items, files }),
		receivePhotoRoute({ photos: createDrizzlePhotos(database), files }),
		listWishesRoute(wishes),
		addWishRoute({ wishes, complete }),
		removeWishRoute(wishes),
		createLinkRoute(links),
		openLinkRoute(sharingPorts(dependencies)),
		searchCollectorsRoute(collectors),
		...visitCollectorRoutes({ collectors, items }),
		listFollowedRoute(collectors),
		...followRoutes({ follows, tellFollowed: notifier.followed }),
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
}): Route[] => [sharePageRoute(sharingPorts(dependencies))];

/** What opens a link, in the app and in a browser. */
const sharingPorts = (dependencies: { database: Database; files: Files }) => ({
	links: createDrizzleShareLinks(dependencies),
	items: createDrizzleItems(dependencies),
	clothes: createDrizzleClothes(dependencies),
});
