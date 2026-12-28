import { useMemo } from 'react';

import ProfileDisplayContainer from '@/components/screens/app/profile/ProfileDisplayContainer';
import type { Item } from '@/modules/collection';
import type { SharedCollection } from '@/modules/sharing';

type SharedCollectionProfileProps = {
	collection: SharedCollection;
	/** Has no account, so no way back to the search and nobody to follow. */
	isVisitor: boolean;
	refreshing: boolean;
	onRefresh: () => Promise<void>;
};

/** Shows a shared collection as a profile. */
export function SharedCollectionProfile({
	collection: { owner, items: sharedItems },
	isVisitor,
	refreshing,
	onRefresh,
}: SharedCollectionProfileProps) {
	const items = useMemo(
		() =>
			sharedItems.map((item): Item => ({
				...item,
				ownerId: owner.id,
				addedAt: '',
				pricePaid: null,
			})),
		[sharedItems, owner.id]
	);

	return (
		<ProfileDisplayContainer
			user={{
				id: owner.id,
				username: owner.username,
				profile_picture: owner.pictureUrl,
				instagram_username: owner.instagram ?? undefined,
				social_media_visibility: owner.instagram !== null,
			}}
			items={items}
			refreshing={refreshing}
			onRefresh={onRefresh}
			showBackButton={!isVisitor}
			isAnonymousUser={isVisitor}
			showSettingsButton={isVisitor}
			showAnonymousMessage={isVisitor}
			isSharedCollection={true}
		/>
	);
}
