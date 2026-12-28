import type { ReactElement } from 'react';

import { render } from '@testing-library/react-native';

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
};

/** For screens that join several contexts, on their in-memory adapters. */
export function renderInApp(
	ui: ReactElement,
	{
		items,
		sharedCollections = createMemorySharedCollections(),
		collectors = createMemoryCollectors(),
		notifications = createMemoryNotifications(),
	}: Dependencies = {}
) {
	return render(
		<SharingProvider
			accountId={ACCOUNT_ID}
			sharedCollections={sharedCollections}
		>
			<SocialProvider accountId={ACCOUNT_ID} collectors={collectors}>
				<NotificationsProvider
					accountId={ACCOUNT_ID}
					notifications={notifications}
				>
					{ui}
				</NotificationsProvider>
			</SocialProvider>
		</SharingProvider>,
		{ wrapper: collectionWrapper({ items }) }
	);
}
