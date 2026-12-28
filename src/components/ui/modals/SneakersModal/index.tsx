import { View } from 'react-native';

import {
	BarcodeSearch,
	type FoundReference,
	SkuSearch,
} from '@/modules/catalog';
import { AddItemForm, type Item, toLegacySneaker } from '@/modules/collection';
import { useModalStore } from '@/store/useModalStore';

import { ModalFooter } from './shared/ModalFooter';
import { EditFormStep } from './steps/EditFormStep';
import { FormImageStep } from './steps/FormImageStep';
import { InitialStep } from './steps/InitialStep';
import { ViewStep } from './steps/ViewStep';
import { WishlistViewStep } from './steps/WishlistViewStep';

export const SneakersModal = () => {
	const modalStep = useModalStore((state) => state.modalStep);
	const isVisible = useModalStore((state) => state.isVisible);
	const currentSneaker = useModalStore((state) => state.currentSneaker);
	const setModalStep = useModalStore((state) => state.setModalStep);
	const foundReference = useModalStore((state) => state.foundReference);
	const resetModalData = useModalStore((state) => state.resetModalData);
	const setFoundReference = useModalStore((state) => state.setFoundReference);
	const setCurrentSneaker = useModalStore((state) => state.setCurrentSneaker);
	const backToStart = () => setModalStep('index');

	const openForm = (reference: FoundReference) => {
		setFoundReference(reference);
		setModalStep('add');
	};

	const showAdded = (item: Item) => {
		setCurrentSneaker(toLegacySneaker(item));
		setModalStep('view');
	};

	if (!isVisible) {
		return null;
	}

	return (
		<View className="flex-1" testID="sneakers-modal">
			<View className="flex-1">
				{modalStep === 'index' && <InitialStep />}

				{modalStep === 'sku' && (
					<SkuSearch onFound={openForm} onBack={backToStart} />
				)}

				{modalStep === 'barcode' && (
					<BarcodeSearch onFound={openForm} onBack={backToStart} />
				)}

				{modalStep === 'add' && (
					<AddItemForm
						found={foundReference}
						onAdded={showAdded}
						onBack={resetModalData}
					/>
				)}

				{modalStep === 'editFormImages' && <FormImageStep />}

				{modalStep === 'editForm' && <EditFormStep />}

				{modalStep === 'view' && currentSneaker && <ViewStep />}

				{modalStep === 'wishlist-view' && currentSneaker && (
					<WishlistViewStep />
				)}
			</View>

			<ModalFooter />
		</View>
	);
};
