import { View } from 'react-native';

import BackButton from '@/components/ui/buttons/BackButton';
import EditButton from '@/components/ui/buttons/EditButton';
import NextSneakerButton from '@/components/ui/buttons/NextSneakerButton';
import { useSession } from '@/contexts/authContext';
import { useModalStore } from '@/store/useModalStore';

import { useSneakerNeighbours } from '../hooks/useSneakerNeighbours';

/** Goes from a sneaker to the next. The other steps bring their own buttons. */
export const ModalFooter = () => {
	const modalStep = useModalStore((state) => state.modalStep);
	const currentSneaker = useModalStore((state) => state.currentSneaker);
	const setModalStep = useModalStore((state) => state.setModalStep);
	const setCurrentSneaker = useModalStore((state) => state.setCurrentSneaker);
	const { previous, next } = useSneakerNeighbours();
	const { user } = useSession();

	if (modalStep !== 'view' && modalStep !== 'wishlist-view') return null;

	const isMine =
		user &&
		!user.is_anonymous &&
		(currentSneaker?.owner?.id === user.id ||
			currentSneaker?.user_id === user.id);

	return (
		<View className="flex-row justify-between w-full pb-6">
			<View className="flex flex-row gap-3">
				<BackButton
					onPressAction={() =>
						previous && setCurrentSneaker(previous)
					}
				/>
				{modalStep === 'view' && isMine && (
					<EditButton
						onPressAction={() => setModalStep('edit')}
						testID="edit-button"
					/>
				)}
			</View>

			<NextSneakerButton
				onPressAction={() => next && setCurrentSneaker(next)}
			/>
		</View>
	);
};
