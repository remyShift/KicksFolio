import { useState } from 'react';

import { useMyProfile } from '@/modules/account';
import {
	type Item,
	ItemsView,
	totalValue,
	useRemoveItem,
} from '@/modules/collection';
import { type ShareSelection, ShareSheet } from '@/modules/sharing';

import { useSheet } from '../item-sheet/sheet';
import type { ProfileOwner } from './profile-owner';
import ProfileHeader from './ProfileHeader';
import { VisitorMessage } from './VisitorMessage';

type CollectionProfileProps = {
	owner: ProfileOwner;
	/** Undefined until they are loaded. */
	items: Item[] | undefined;
	hasFailed?: boolean;
	refreshing: boolean;
	onRefresh: () => Promise<void>;
	/** Has no account. */
	isVisitor?: boolean;
	showBackButton?: boolean;
	showSettingsButton?: boolean;
	isSharedCollection?: boolean;
};

/** A profile on top of the items of its owner, me or someone else. */
export function CollectionProfile({
	owner,
	items,
	hasFailed = false,
	refreshing,
	onRefresh,
	isVisitor = false,
	showBackButton = false,
	showSettingsButton = false,
	isSharedCollection = false,
}: CollectionProfileProps) {
	const isMine = useMyProfile()?.id === owner.id;
	const [shared, setShared] = useState<ShareSelection | null>(null);
	const openSheet = useSheet(({ open }) => open);
	const removeItem = useRemoveItem();

	const canShare = isMine && !isSharedCollection && !!items?.length;

	return (
		<>
			<ItemsView
				items={items}
				hasFailed={hasFailed}
				renderHeader={({ filters, count }) => (
					<>
						<ProfileHeader
							owner={owner}
							isMine={isMine}
							isVisitor={isVisitor}
							itemsCount={items?.length ?? 0}
							totalValue={totalValue(items ?? [])}
							showBackButton={showBackButton}
							showSettingsButton={showSettingsButton}
							onShare={
								canShare
									? () =>
											setShared({
												choices: filters,
												count,
												username: owner.username,
											})
									: undefined
							}
						/>
						{isVisitor && !!items?.length && <VisitorMessage />}
					</>
				)}
				refreshing={refreshing}
				onRefresh={onRefresh}
				onOpen={(item, shown) =>
					openSheet({ name: 'item', item, shown })
				}
				onAdd={
					isMine ? () => openSheet({ name: 'waysToAdd' }) : undefined
				}
				onRemove={isMine ? ({ id }) => removeItem(id) : undefined}
			/>
			<ShareSheet selection={shared} onClose={() => setShared(null)} />
		</>
	);
}
