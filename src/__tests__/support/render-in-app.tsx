import type { ReactElement, ReactNode } from 'react';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { render } from '@testing-library/react-native';

import { AccountProvider } from '@/modules/account';
import { createMemoryAccounts } from '@/modules/account/infra/memory-accounts';
import { createMemoryProfiles } from '@/modules/account/infra/memory-profiles';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';
import { CatalogProvider } from '@/modules/catalog';
import { createMemorySearch } from '@/modules/catalog/infra/memory-search';
import type { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	collectionWrapper,
} from '@/modules/collection/shared/render-in-collection';
import { NotificationsProvider } from '@/modules/notifications';
import { createMemoryNotifications } from '@/modules/notifications/infra/memory-notifications';
import { SharingProvider } from '@/modules/sharing';
import { createMemorySharedCollections } from '@/modules/sharing/infra/memory-shared-collections';
import { SocialProvider } from '@/modules/social';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';

/** Who is signed in, unless the test says otherwise. */
export const ME = {
	id: ACCOUNT_ID,
	email: 'me@example.com',
	username: 'me',
	size: 42.5,
	sizeUnit: 'EU',
	pictureUrl: null,
	instagram: null,
	isInstagramVisible: true,
} as const;

/** A phone with a home indicator. */
const PHONE = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, right: 0, bottom: 34, left: 0 },
};

type Dependencies = {
	items?: ReturnType<typeof createMemoryItems>;
	sharedCollections?: ReturnType<typeof createMemorySharedCollections>;
	collectors?: ReturnType<typeof createMemoryCollectors>;
	notifications?: ReturnType<typeof createMemoryNotifications>;
	sessions?: ReturnType<typeof createMemorySessions>;
	profiles?: ReturnType<typeof createMemoryProfiles>;
	search?: ReturnType<typeof createMemorySearch>;
};

/** For what joins several contexts, on their in-memory adapters. */
export function appWrapper({
	items,
	sharedCollections = createMemorySharedCollections(),
	collectors = createMemoryCollectors(),
	notifications = createMemoryNotifications(),
	sessions = createMemorySessions({ accountId: ACCOUNT_ID }),
	profiles = createMemoryProfiles([ME]),
	search = createMemorySearch([]),
}: Dependencies = {}) {
	const Collection = collectionWrapper({ items });
	const accounts = createMemoryAccounts();

	return function Wrapper({ children }: { children: ReactNode }) {
		return (
			<SafeAreaProvider initialMetrics={PHONE}>
				<Collection>
					<AccountProvider
						accounts={accounts}
						profiles={profiles}
						sessions={sessions}
					>
						<SharingProvider
							accountId={ACCOUNT_ID}
							sharedCollections={sharedCollections}
						>
							<SocialProvider
								accountId={ACCOUNT_ID}
								collectors={collectors}
							>
								<NotificationsProvider
									accountId={ACCOUNT_ID}
									notifications={notifications}
								>
									<CatalogProvider search={search}>
										{children}
									</CatalogProvider>
								</NotificationsProvider>
							</SocialProvider>
						</SharingProvider>
					</AccountProvider>
				</Collection>
			</SafeAreaProvider>
		);
	};
}

export const renderInApp = (ui: ReactElement, dependencies?: Dependencies) =>
	render(ui, { wrapper: appWrapper(dependencies) });
