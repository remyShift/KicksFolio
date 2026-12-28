import { useCallback } from 'react';

import { useSession } from '@/contexts/authContext';
import { useModalStore } from '@/store/useModalStore';
import { Sneaker } from '@/types/sneaker';

export const useModalContext = () => {
	const setCurrentSneaker = useModalStore((state) => state.setCurrentSneaker);
	const setModalStep = useModalStore((state) => state.setModalStep);
	const setIsVisible = useModalStore((state) => state.setIsVisible);
	const setContextSneakers = useModalStore(
		(state) => state.setContextSneakers
	);
	const resetModalData = useModalStore((state) => state.resetModalData);

	const isWishlistSneaker = useCallback((sneaker: Sneaker) => {
		return (
			sneaker.wishlist === true ||
			sneaker.wishlist_added_at != null ||
			(sneaker.condition == null &&
				sneaker.status_id == null &&
				sneaker.size_eu == null &&
				sneaker.size_us == null)
		);
	}, []);

	/** The arrows of the modal go through `contextSneakers`, in this order. */
	const openSneakerModal = useCallback(
		(sneaker: Sneaker, contextSneakers: Sneaker[]) => {
			setContextSneakers(contextSneakers);
			setCurrentSneaker(sneaker);
			const modalStep = isWishlistSneaker(sneaker)
				? 'wishlist-view'
				: 'view';
			setModalStep(modalStep);
			setIsVisible(true);
		},
		[
			setCurrentSneaker,
			setModalStep,
			setIsVisible,
			setContextSneakers,
			isWishlistSneaker,
		]
	);

	const openModalForNewSneaker = useCallback(() => {
		resetModalData();
		setModalStep('index');
		setIsVisible(true);
	}, [resetModalData, setModalStep, setIsVisible]);

	return {
		openSneakerModal,
		openModalForNewSneaker,
	};
};
