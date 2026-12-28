import { Alert, Share } from 'react-native';

import { useModalContext } from '@/components/ui/modals/SneakersModal/hooks/useModalContext';
import { useSession } from '@/contexts/authContext';
import { useShareCollection } from '@/hooks/useShareCollection';
import {
	Item,
	ItemFilters,
	ItemsView,
	toLegacySneaker,
	totalValue,
} from '@/modules/collection';
import { useModalStore } from '@/store/useModalStore';
import { FilterState } from '@/types/filter';
import { SneakerStatus } from '@/types/sneaker';
import { SearchUser, User } from '@/types/user';

import { AnonymousUserMessage } from '../../share-collection/AnonymousUserMessage';
import ProfileHeader from './ProfileHeader';
import { useSneakerDeletion } from './useSneakerDeletion';

interface ProfileDisplayContainerProps {
	user: User | SearchUser;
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

const STATUS_IDS = {
	rocking: SneakerStatus.ROCKING,
	selling: SneakerStatus.SELLING,
	stocking: SneakerStatus.STOCKING,
};

/** The format stored with a share link. */
function toFilterState(filters: ItemFilters): FilterState {
	return {
		brands: filters.brand ? [filters.brand] : [],
		sizes: filters.size ? [String(filters.size)] : [],
		conditions: filters.condition ? [String(filters.condition)] : [],
		statuses: filters.status ? [STATUS_IDS[filters.status]] : [],
	};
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
	const { createShareLink } = useShareCollection(user.id);
	const { openSneakerModal } = useModalContext();
	const confirmDeletion = useSneakerDeletion();

	const isOwner = user.id === currentUser?.id;

	const share = async (filters: ItemFilters, count: number) => {
		const hasFilters = Object.values(filters).some(
			(filter) => filter !== undefined
		);

		const shareLink = async () => {
			try {
				const { url } = await createShareLink(toFilterState(filters));

				await Share.share({
					message: `Check out @${user.username}'s sneaker collection on KicksFolio! 🔥\n\n${hasFilters ? 'Filtered' : 'Complete'} collection (${count} sneakers)\n\n${url}`,
					title: `@${user.username}'s Sneaker Collection - KicksFolio`,
				});
			} catch (error) {
				console.error('Error sharing collection:', error);
			}
		};

		if (!hasFilters) return shareLink();

		Alert.alert(
			'Filters Active',
			`You have filters applied to your collection. Only ${count} sneakers matching your filters will be shared.\n\nDo you want to continue?`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{ text: 'Share', onPress: shareLink },
			]
		);
	};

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
						onSharePress={() => share(filters, count)}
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
			onRemove={isOwner ? ({ id }) => confirmDeletion(id) : undefined}
		/>
	);
}
