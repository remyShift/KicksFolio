import { useMemo } from 'react';

import type { Item } from '@/modules/collection';
import type { Collector, VisitedItem } from '@/modules/social';

import { CollectionProfile } from './CollectionProfile';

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
				note: null,
			})),
		[visitedItems, collector.id]
	);

	return (
		<CollectionProfile
			owner={collector}
			items={items}
			showBackButton={true}
			{...list}
		/>
	);
}
