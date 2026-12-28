import { useMemo } from 'react';

import ProfileDisplayContainer from '@/components/screens/app/profile/ProfileDisplayContainer';
import type { Item } from '@/modules/collection';
import type { Collector, VisitedItem } from '@/modules/social';
import { toProfileUser } from '@/utils/profileUtils';

type CollectorProfileProps = {
	collector: Collector;
	/** Undefined until they are loaded. */
	items: VisitedItem[] | undefined;
	hasFailed: boolean;
	refreshing: boolean;
	onRefresh: () => Promise<void>;
};

/** Shows someone else's profile and items. */
export function CollectorProfile({
	collector,
	items: visitedItems,
	...list
}: CollectorProfileProps) {
	const items = useMemo(
		() =>
			visitedItems?.map((item): Item => ({
				...item,
				ownerId: collector.id,
				pricePaid: null,
			})),
		[visitedItems, collector.id]
	);

	return (
		<ProfileDisplayContainer
			user={toProfileUser(collector)}
			items={items}
			showBackButton={true}
			{...list}
		/>
	);
}
