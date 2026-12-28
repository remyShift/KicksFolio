import { useTranslation } from 'react-i18next';

import { useSession } from '@/contexts/authContext';
import { ImageStorage } from '@/domain/ImageStorage';
import { SneakerHandler } from '@/domain/SneakerHandler';
import useToast from '@/hooks/ui/useToast';
import { useRefreshItems } from '@/modules/collection';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';
import { imageStorageProxy } from '@/tech/proxy/ImageProxy';
import { sneakerProxy } from '@/tech/proxy/SneakerProxy';
import { SneakerPhoto } from '@/types/image';
import { Sneaker } from '@/types/sneaker';
import {
	createSneakerSchema,
	SneakerFormData,
	ValidatedSneakerData,
} from '@/validation/sneaker';

import { ModalStep } from '../types';

interface Callbacks {
	setCurrentSneaker?: (sneaker: Sneaker | null) => void;
	setModalStep: (step: ModalStep) => void;
	setErrorMsg: (error: string) => void;
}

export const useSneakerAPI = () => {
	const { user } = useSession();
	const refreshItems = useRefreshItems();
	const { showSuccessToast, showErrorToast } = useToast();
	const { t } = useTranslation();
	const { currentUnit } = useSizeUnitStore();

	const imageHandler = new ImageStorage(imageStorageProxy);
	const sneakerHandler = new SneakerHandler(sneakerProxy);

	const validateSneakerData = (formData: SneakerFormData) => {
		return new Promise<{
			isValid: boolean;
			errors: { [key: string]: string };
			validatedData?: ValidatedSneakerData;
		}>((resolve) => {
			const validationData = {
				images: formData.images,
				model: formData.model,
				brand_id: formData.brand_id,
				status_id: formData.status_id,
				size: formData.size.toString(),
				condition: formData.condition.toString(),
				price_paid: formData.price_paid || undefined,
				description: formData.description || undefined,
				og_box: formData.og_box || false,
				ds: formData.ds || false,
				is_women: formData.is_women || false,
			};

			const parseResult = createSneakerSchema().safeParse(validationData);

			if (parseResult.success) {
				resolve({
					isValid: true,
					errors: {},
					validatedData: parseResult.data,
				});
			} else {
				const errors: {
					[key: string]: string;
				} = {};
				parseResult.error.issues.forEach((err) => {
					const field = String(err.path[0]);
					errors[field] = err.message;
				});
				resolve({
					isValid: false,
					errors,
				});
			}
		});
	};

	const handleFormUpdate = async (
		sneakerId: string,
		formData: SneakerFormData,
		callbacks?: Callbacks
	) => {
		if (!user) {
			callbacks?.setErrorMsg('No session token');
			return Promise.reject('No session token');
		}

		return validateSneakerData(formData)
			.then(async (validationResult) => {
				if (!validationResult.isValid) {
					const firstError = Object.values(
						validationResult.errors
					)[0];
					callbacks?.setErrorMsg(
						(firstError as string) || 'Validation failed'
					);
					return Promise.reject('Validation failed');
				}

				const validatedData = validationResult.validatedData!;

				const referenceImageUri =
					await sneakerHandler.getReferenceImage(sneakerId);

				const personalImages = formData.images.filter(
					(img) => img.uri !== referenceImageUri
				);

				const processedImages =
					personalImages.length > 0
						? await imageHandler.processAndUploadSneaker(
								personalImages.map((img) => ({
									uri: img.uri,
									id: img.id,
								})),
								user.id,
								sneakerId
							)
						: [];

				const sneakerUpdates: Partial<
					Sneaker & {
						size?: number;
					}
				> = {
					model: validatedData.model,
					brand_id: validatedData.brand_id,
					status_id: validatedData.status_id,
					size: parseFloat(validatedData.size),
					condition: parseInt(validatedData.condition),
					images: processedImages.map((img) => ({
						id: img.id,
						uri: img.uri,
						type: 'personal',
					})),
					price_paid: validatedData.price_paid
						? parseFloat(validatedData.price_paid)
						: undefined,
					description: validatedData.description,
					gender: formData.is_women ? 'women' : 'men',
					og_box: validatedData.og_box || false,
					ds: validatedData.ds || false,
				};

				return sneakerHandler.update(
					sneakerId,
					sneakerUpdates,
					currentUnit
				);
			})
			.then((response: Sneaker) => {
				if (response && callbacks) {
					const sneakerWithAltText = {
						...response,
						images: response.images.map((img, index) => ({
							...img,
							alt:
								img.alt ||
								`${response.model} image ${index + 1}`,
						})),
					};

					callbacks.setCurrentSneaker?.(sneakerWithAltText);
					callbacks.setModalStep('view');
					refreshItems().then(() => {
						showSuccessToast(
							`♻️ ${sneakerWithAltText.model} ${t(
								'collection.modal.form.success.updated'
							)}`,
							t(
								'collection.modal.form.success.updatedDescription'
							)
						);
					});
				} else {
					console.error('No response or callbacks');
				}
				return response;
			})
			.catch((error: Error) => {
				showErrorToast(
					t('collection.modal.form.errors.sneaker.error'),
					t('collection.modal.form.errors.sneaker.errorDescription')
				);
				callbacks?.setErrorMsg(
					`An error occurred while updating the sneaker: ${error.message}`
				);
				throw error;
			});
	};

	return {
		handleFormUpdate,
	};
};
