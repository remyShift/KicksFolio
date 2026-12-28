import { View } from 'react-native';

import { BarcodeSearch, SkuSearch } from '@/modules/catalog';
import { useModalStore } from '@/store/useModalStore';

import { useFoundReference } from './hooks/useFoundReference';
import { ModalFooter } from './shared/ModalFooter';
import { EditFormStep } from './steps/EditFormStep';
import { FormDetailsStep } from './steps/FormDetailsStep';
import { FormImageStep } from './steps/FormImageStep';
import { InitialStep } from './steps/InitialStep';
import { ViewStep } from './steps/ViewStep';
import { WishlistViewStep } from './steps/WishlistViewStep';

export const SneakersModal = () => {
	const modalStep = useModalStore((state) => state.modalStep);
	const isVisible = useModalStore((state) => state.isVisible);
	const currentSneaker = useModalStore((state) => state.currentSneaker);
	const setModalStep = useModalStore((state) => state.setModalStep);
	const openForm = useFoundReference();
	const backToStart = () => setModalStep('index');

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

				{modalStep === 'addFormImages' && <FormImageStep />}

				{modalStep === 'addFormDetails' && <FormDetailsStep />}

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
