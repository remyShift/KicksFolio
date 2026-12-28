import { memo } from 'react';

import { Sneaker } from '@/types/sneaker';

import SwipeableRow from './SwipeableRow';

interface SwipeableWrapperProps {
	item: Sneaker;
	showOwnerInfo?: boolean;
	userSneakers?: Sneaker[];
	onCloseRow?: () => void;
	customSwipeActions?: React.ComponentType<{
		sneaker: Sneaker;
		closeRow: () => void;
		userSneakers?: Sneaker[];
		isOwner?: boolean;
	}>;
	customMainContent?: React.ComponentType<{
		sneaker: Sneaker;
		showOwnerInfo?: boolean;
	}>;
	getIsOwner?: (item: Sneaker) => boolean;
}

function SwipeableWrapper({
	item,
	showOwnerInfo = false,
	userSneakers,
	onCloseRow,
	customSwipeActions: SwipeActions,
	customMainContent: MainContent,
	getIsOwner,
}: SwipeableWrapperProps) {
	if (!SwipeActions || !MainContent) {
		console.warn(
			'SwipeableWrapper: customSwipeActions et customMainContent sont requis'
		);
		return null;
	}

	const isOwner = getIsOwner ? getIsOwner(item) : false;

	return (
		<SwipeableRow
			id={item.id}
			actionCount={isOwner ? 2 : 1}
			onCloseRow={onCloseRow}
			renderActions={(closeRow) => (
				<SwipeActions
					sneaker={item}
					closeRow={closeRow}
					userSneakers={userSneakers}
					isOwner={isOwner}
				/>
			)}
		>
			<MainContent sneaker={item} showOwnerInfo={showOwnerInfo} />
		</SwipeableRow>
	);
}

export default memo(SwipeableWrapper);
