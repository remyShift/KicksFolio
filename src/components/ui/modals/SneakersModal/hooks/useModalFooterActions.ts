import { useTranslation } from 'react-i18next';

import { useSession } from '@/contexts/authContext';
import useToast from '@/hooks/ui/useToast';
import { useRemoveItem } from '@/modules/collection';
import { useModalStore } from '@/store/useModalStore';
import { SneakerFormData } from '@/validation/sneaker';

import { useSneakerAPI } from './useSneakerAPI';
import { useSneakerNeighbours } from './useSneakerNeighbours';

export const useModalFooterActions = () => {
	const { t } = useTranslation();
	const { showSuccessToast, showErrorToast, showInfoToast } = useToast();
	const { user } = useSession();

	const {
		modalStep,
		sneakerSKU,
		setModalStep,
		setErrorMsg,
		setFetchedSneaker,
		fetchedSneaker,
		estimatedValue,
		gender,
		sku,
		validateForm,
		resetModalData,
		setCurrentSneaker,
		setIsVisible,
		currentSneaker,
		isLoading,
		setIsLoading,
	} = useModalStore();

	const { previous, next } = useSneakerNeighbours();

	const isAnonymous = !user || user.is_anonymous === true;

	const { handleSkuSearch, handleAddSneaker, handleFormUpdate } =
		useSneakerAPI();
	const removeItem = useRemoveItem();

	const handleEditAction = () => {
		if (isAnonymous) {
			showErrorToast(
				'Action non autorisée',
				'Connectez-vous pour modifier des sneakers'
			);
			return;
		}
		setModalStep('editForm');
	};

	const handleDeleteAction = () => {
		if (!currentSneaker) return;

		removeItem(currentSneaker.id, () => {
			resetModalData();
			setModalStep('index');
			setIsVisible(false);
			setCurrentSneaker(null);
		});
	};

	const handleNextAction = () => {
		if (
			isAnonymous &&
			[
				'index',
				'sku',
				'addFormImages',
				'addFormDetails',
				'editFormImages',
				'editForm',
			].includes(modalStep)
		) {
			showErrorToast(
				'Action non autorisée',
				'Connectez-vous pour ajouter ou modifier des sneakers'
			);
			return;
		}

		switch (modalStep) {
			case 'index':
				setErrorMsg('');
				setModalStep('sku');
				break;
			case 'sku':
				if (isLoading) return;

				if (!sneakerSKU.trim()) {
					setErrorMsg(t('collection.modal.form.errors.sku.required'));
					return;
				}

				if (fetchedSneaker) {
					setModalStep('addFormImages');
					return;
				}

				showInfoToast(
					t('collection.messages.searching.title'),
					t('collection.messages.searching.description')
				);
				setErrorMsg('');
				setIsLoading(true);
				handleSkuSearch(sneakerSKU, {
					setFetchedSneaker,
					setModalStep,
					setErrorMsg,
				})
					.then(() => {
						showSuccessToast(
							t('collection.messages.found.title'),
							t('collection.messages.found.description')
						);
					})
					.finally(() => {
						setIsLoading(false);
					});
				break;
			case 'barcode':
				break;
			case 'addFormImages':
				const { sneakerToAdd } = useModalStore.getState();
				if (!sneakerToAdd?.images || sneakerToAdd.images.length === 0) {
					setErrorMsg(
						t('collection.modal.form.errors.images.required')
					);
					return;
				}
				setErrorMsg('');
				setModalStep('addFormDetails');
				break;
			case 'addFormDetails':
				if (isLoading) return;

				if (validateForm) {
					showInfoToast(
						t('collection.messages.adding.title'),
						t('collection.messages.adding.description')
					);
					setIsLoading(true);
					validateForm()
						.then(async (result) => {
							if (result.isValid && result.data) {
								return handleAddSneaker(
									result.data as SneakerFormData,
									{
										setCurrentSneaker,
										setModalStep,
										setErrorMsg,
									},
									estimatedValue,
									gender,
									sku,
									useModalStore
										.getState()
										.sneakerToAdd?.images?.find(
											(img) => img.id === ''
										)?.uri
								);
							} else {
								setErrorMsg(result.errorMsg);
							}
						})
						.catch((error) => {
							setErrorMsg(
								t(
									'collection.modal.form.errors.sneaker.error'
								) + error
							);
						})
						.finally(() => setIsLoading(false));
				}
				break;
			case 'editFormImages':
				const { sneakerToAdd: currentSneakerToAdd } =
					useModalStore.getState();
				if (
					!currentSneakerToAdd?.images ||
					currentSneakerToAdd.images.length === 0
				) {
					setErrorMsg(
						t('collection.modal.form.errors.images.required')
					);
					return;
				}
				setErrorMsg('');
				setModalStep('editForm');
				break;
			case 'editForm':
				if (isLoading) return;

				if (validateForm && currentSneaker) {
					showInfoToast(
						t('collection.messages.updating.title'),
						t('collection.messages.updating.description')
					);
					setIsLoading(true);
					validateForm()
						.then(async (result) => {
							if (result.isValid && result.data) {
								return handleFormUpdate(
									currentSneaker.id,
									result.data as SneakerFormData,
									{
										setCurrentSneaker,
										setModalStep,
										setErrorMsg,
									}
								);
							} else {
								setErrorMsg(result.errorMsg);
							}
						})
						.catch((error) => {
							setErrorMsg(error.message);
						})
						.finally(() => {
							setIsLoading(false);
						});
				} else {
					if (!validateForm) {
						setErrorMsg(
							t(
								'collection.modal.form.errors.validateForm.missing'
							)
						);
					}
					if (!currentSneaker) {
						setErrorMsg(
							t(
								'collection.modal.form.errors.currentSneaker.missing'
							)
						);
					}
				}
				break;
			case 'view':
			case 'wishlist-view':
				if (next) setCurrentSneaker(next);
				break;
		}
	};

	const handleBackAction = () => {
		switch (modalStep) {
			case 'sku':
				setErrorMsg('');
				setModalStep('index');
				break;
			case 'barcode':
				setErrorMsg('');
				setModalStep('index');
				break;
			case 'addFormImages':
				resetModalData();
				setModalStep('index');
				break;
			case 'addFormDetails':
				setErrorMsg('');
				setModalStep('addFormImages');
				break;
			case 'editFormImages':
				setErrorMsg('');
				setModalStep('editForm');
				break;
			case 'editForm':
				setErrorMsg('');
				setModalStep('view');
				break;
			case 'view':
			case 'wishlist-view':
				if (previous) setCurrentSneaker(previous);
				break;
		}
	};

	return {
		handleNextAction,
		handleBackAction,
		handleEditAction,
		handleDeleteAction,
		isLoading,
	};
};
