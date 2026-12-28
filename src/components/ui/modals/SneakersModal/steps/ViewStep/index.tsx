import { useSession } from '@/contexts/authContext';
import { ItemDetails, toItem, WishButton } from '@/modules/collection';
import { useModalStore } from '@/store/useModalStore';

export const ViewStep = () => {
	const { currentSneaker } = useModalStore();
	const { user } = useSession();

	if (!currentSneaker) {
		return null;
	}

	const item = toItem(currentSneaker);

	return (
		<ItemDetails
			item={item}
			action={
				user &&
				!user.is_anonymous && (
					<WishButton referenceId={item.details.reference.id} />
				)
			}
		/>
	);
};
