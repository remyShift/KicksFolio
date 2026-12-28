import { type ReactNode, useState } from 'react';

import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Image, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { zodResolver } from '@hookform/resolvers/zod';

import BackButton from '@/components/ui/buttons/BackButton';
import EditImagesButton from '@/components/ui/buttons/EditImagesButton';
import NextButton from '@/components/ui/buttons/NextButton';
import { PhotoCarousel } from '@/components/ui/images/photoCaroussel/PhotoCarousel';
import ErrorMsg from '@/components/ui/text/ErrorMsg';
import { usePreferences } from '@/platform/preferences/preferences';

import type { ItemDraft } from '../../domain/new-item';
import { itemSchema, type ItemValues } from './item-schema';
import { ItemFields, type ModelDraft } from './ItemFields';

const MAX_PICTURES = 3;

type Step = 'photos' | 'details';

type ItemFormProps = {
	subject: Parameters<typeof itemSchema>[1];
	initialValues: ItemValues;
	/** Going back from this one leaves the form. */
	firstStep: Step;
	/** Shown with the photos, but not one of them. */
	referencePicture?: string | null;
	canDescribe?: (model: ModelDraft) => boolean;
	/** The form tells when it fails, and keeps what is typed. */
	onSubmit: (draft: ItemDraft) => Promise<void>;
	onBack: () => void;
	texts: {
		photosTitle: string;
		photosDescription: string;
		showDetails: string;
		submit: string;
	};
	submitTestID: string;
	/** Next to the back button. */
	action?: ReactNode;
};

/** What the owner says about an item, to add it or to change it. */
export function ItemForm({
	subject,
	initialValues,
	firstStep,
	referencePicture = null,
	canDescribe = () => true,
	onSubmit,
	onBack,
	texts,
	submitTestID,
	action,
}: ItemFormProps) {
	const { t } = useTranslation();
	const unit = usePreferences(({ sizeUnit }) => sizeUnit);
	const [step, setStep] = useState(firstStep);
	const [isTyping, setIsTyping] = useState(false);

	const form = useForm<ItemValues, unknown, ItemDraft>({
		resolver: zodResolver(itemSchema(unit, subject)),
		mode: 'onSubmit',
		reValidateMode: 'onBlur',
		shouldFocusError: false,
		defaultValues: initialValues,
	});
	const { errors, isSubmitting } = form.formState;
	const photos = useWatch({ control: form.control, name: 'photos' });
	const pictures = photos.map(({ uri }) => uri);
	if (referencePicture) pictures.unshift(referencePicture);

	const { root, ...fieldErrors } = errors;
	const messages = Object.values(fieldErrors).map(({ message }) => message);
	const error =
		messages.length > 1
			? 'ui.errors.global'
			: (messages[0] ?? root?.message);

	const submit = form.handleSubmit(async (draft) => {
		try {
			await onSubmit(draft);
		} catch {
			form.setError('root', {
				message: 'collection.modal.form.errors.sneaker.error',
			});
		}
	});

	const showDetails = async () => {
		if (await form.trigger('photos')) setStep('details');
	};

	const goBack = () => (step === firstStep ? onBack() : setStep(firstStep));

	if (step === 'photos') {
		return (
			<View className="flex-1">
				<View className="flex-1 p-4">
					<View className="mb-6">
						<Text className="font-open-sans-bold text-xl text-center mb-2 text-gray-900">
							{texts.photosTitle}
						</Text>
						<Text className="font-open-sans text-center text-gray-600">
							{texts.photosDescription}
						</Text>
					</View>

					<View className="flex-1 justify-center gap-4">
						<PhotoCarousel
							photos={photos}
							height={190}
							mode="edit"
							onPhotosChange={(changed) => {
								form.setValue('photos', changed);
								form.clearErrors('photos');
							}}
							maxImages={
								MAX_PICTURES - (referencePicture ? 1 : 0)
							}
						/>
						<ErrorMsg content={error && t(error)} display />
					</View>
				</View>

				<View className="flex-row justify-between w-full pb-6">
					<BackButton onPressAction={goBack} />
					<NextButton
						content={texts.showDetails}
						onPressAction={showDetails}
						testID="next-to-details"
					/>
				</View>
			</View>
		);
	}

	return (
		<View className="flex-1">
			<KeyboardAwareScrollView
				className="flex-1"
				scrollEnabled={isTyping}
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ flexGrow: 1, padding: 8 }}
				bottomOffset={10}
			>
				<View className="flex-1 gap-4">
					<View className="mb-4">
						<View className="flex-row justify-between items-center mb-2">
							<Text className="font-open-sans-bold text-base text-gray-900">
								{t('collection.modal.titles.selectedImages')}
							</Text>
							<EditImagesButton
								handleEditImages={() => setStep('photos')}
							/>
						</View>
						<View className="flex-row gap-2">
							{pictures.map((uri) => (
								<Image
									key={uri}
									source={{ uri }}
									className="w-28 h-20 rounded-md"
									resizeMode="cover"
								/>
							))}
						</View>
					</View>

					<ErrorMsg content={error && t(error)} display />
					<ItemFields
						form={form}
						unit={unit}
						canDescribe={canDescribe}
						onTyping={setIsTyping}
					/>
				</View>
			</KeyboardAwareScrollView>

			<View className="flex-row justify-between w-full pb-6">
				<View className="flex-row gap-3">
					<BackButton onPressAction={goBack} />
					{action}
				</View>
				<NextButton
					content={texts.submit}
					onPressAction={submit}
					disabled={isSubmitting}
					testID={submitTestID}
				/>
			</View>
		</View>
	);
}
