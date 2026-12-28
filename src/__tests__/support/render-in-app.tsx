import type { ReactElement, ReactNode } from 'react';

import { render } from '@testing-library/react-native';

import { AccountProvider } from '@/modules/account';
import { createMemoryAccounts } from '@/modules/account/infra/memory-accounts';
import { createMemoryProfiles } from '@/modules/account/infra/memory-profiles';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';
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

type Dependencies = {
	items?: ReturnType<typeof createMemoryItems>;
	sharedCollections?: ReturnType<typeof createMemorySharedCollections>;
	collectors?: ReturnType<typeof createMemoryCollectors>;
	notifications?: ReturnType<typeof createMemoryNotifications>;
	sessions?: ReturnType<typeof createMemorySessions>;
	profiles?: ReturnType<typeof createMemoryProfiles>;
};

/** For what joins several contexts, on their in-memory adapters. */
export function appWrapper({
	items,
	sharedCollections = createMemorySharedCollections(),
	collectors = createMemoryCollectors(),
	notifications = createMemoryNotifications(),
	sessions = createMemorySessions({ accountId: ACCOUNT_ID }),
	profiles = createMemoryProfiles(),
}: Dependencies = {}) {
	const Collection = collectionWrapper({ items });
	const accounts = createMemoryAccounts();

	return function Wrapper({ children }: { children: ReactNode }) {
		return (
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
								{children}
							</NotificationsProvider>
						</SocialProvider>
					</SharingProvider>
				</AccountProvider>
			</Collection>
		);
	};
}

export const renderInApp = (ui: ReactElement, dependencies?: Dependencies) =>
	render(ui, { wrapper: appWrapper(dependencies) });
