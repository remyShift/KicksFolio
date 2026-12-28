import * as SecureStore from 'expo-secure-store';

import i18n from '@/locales/i18n';
import { createHttpAccounts } from '@/modules/account/infra/http-accounts';
import { createHttpProfiles } from '@/modules/account/infra/http-profiles';
import { createHttpSessions } from '@/modules/account/infra/http-sessions';
import { createHttpSearch } from '@/modules/catalog/infra/http-search';
import { createHttpItems } from '@/modules/collection/infra/http-items';
import { createHttpWishes } from '@/modules/collection/infra/http-wishes';
import { createHttpNotifications } from '@/modules/notifications/infra/http-notifications';
import { createHttpSharedCollections } from '@/modules/sharing/infra/http-shared-collections';
import { createHttpCollectors } from '@/modules/social/infra/http-collectors';
import { readPicture } from '@/platform/read-picture';
import { createServer } from '@/platform/server';
import { createSessionCookie } from '@/platform/session-cookie';
import { askAppleToken, openSignInPage } from '@/platform/sign-in-with';
import type { OpenIssue } from '@/support/bug-report/open-issue';

const SHARE_PAGE_URL = 'https://share.kicksfolio.com/shared.html';

/** `url` has no slash at the end. */
export function createServerBackend(url: string) {
	const cookie = createSessionCookie(SecureStore);
	const server = createServer({
		url,
		readCookie: cookie.read,
		saveCookie: cookie.save,
		readLanguage: () => i18n.language,
	});

	/** One line for the device, as the server asks. */
	const openIssue: OpenIssue = ({ device, ...report }) =>
		server.call('POST', '/v1/bug-reports', {
			...report,
			device: device.replaceAll('\n', ', '),
		});

	return {
		openIssue,
		accounts: createHttpAccounts(server, {
			readPicture,
			askAppleToken,
			openSignInPage,
		}),
		profiles: createHttpProfiles(server, readPicture),
		sessions: createHttpSessions(server, cookie),
		search: createHttpSearch(server),
		items: createHttpItems(server, readPicture),
		wishes: createHttpWishes(server),
		sharedCollections: createHttpSharedCollections(server, SHARE_PAGE_URL),
		collectors: createHttpCollectors(server),
		notifications: createHttpNotifications(server),
	};
}
