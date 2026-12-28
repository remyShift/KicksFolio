import { useModalContext } from '@/components/ui/modals/SneakersModal/hooks/useModalContext';
import { useSession } from '@/contexts/authContext';
import {
	Item,
	ItemsView,
	toLegacySneaker,
	totalValue,
	useRemoveItem,
} from '@/modules/collection';
import { useShareCollection } from '@/modules/sharing';
import { useModalStore } from '@/store/useModalStore';
import { ProfileUser } from '@/types/user';

import { AnonymousUserMessage } from './AnonymousUserMessage';
import ProfileHeader from './ProfileHeader';

interface ProfileDisplayContainerProps {
	user: ProfileUser;
	/** Undefined until they are loaded. */
	items: Item[] | undefined;
	hasFailed?: boolean;
	refreshing: boolean;
	onRefresh: () => Promise<void>;
	showBackButton?: boolean;
	isAnonymousUser?: boolean;
	showSettingsButton?: boolean;
	showAnonymousMessage?: boolean;
	isSharedCollection?: boolean;
}

export default function ProfileDisplayContainer({
	user,
	items,
	hasFailed = false,
	refreshing,
	onRefresh,
	showBackButton = false,
	isAnonymousUser = false,
	showSettingsButton = false,
	showAnonymousMessage = false,
	isSharedCollection = false,
}: ProfileDisplayContainerProps) {
	const { user: currentUser } = useSession();
	const shareCollection = useShareCollection();
	const { openSneakerModal } = useModalContext();
	const removeItem = useRemoveItem();

	const isOwner = user.id === currentUser?.id;

	const addSneaker = () => {
		const { resetModalData, setModalStep, setIsVisible } =
			useModalStore.getState();
		resetModalData();
		setModalStep('index');
		setIsVisible(true);
	};

	return (
		<ItemsView
			items={items}
			hasFailed={hasFailed}
			renderHeader={({ filters, count }) => (
				<>
					<ProfileHeader
						user={user}
						sneakersCount={items?.length ?? 0}
						totalValue={totalValue(items ?? [])}
						showBackButton={showBackButton}
						onSharePress={() =>
							shareCollection({
								choices: filters,
								count,
								username: user.username,
							})
						}
						isAnonymousUser={isAnonymousUser}
						showSettingsButton={showSettingsButton}
						isSharedCollection={isSharedCollection}
					/>
					{showAnonymousMessage && items && items.length > 0 && (
						<AnonymousUserMessage />
					)}
				</>
			)}
			refreshing={refreshing}
			onRefresh={onRefresh}
			onOpen={(item, shown) =>
				openSneakerModal(
					toLegacySneaker(item),
					shown.map(toLegacySneaker)
				)
			}
			onAdd={isOwner ? addSneaker : undefined}
			onRemove={isOwner ? ({ id }) => removeItem(id) : undefined}
		/>
	);
}
