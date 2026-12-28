import { useState } from 'react';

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
import type { FoundReference } from '@/modules/catalog';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';

import type { Item } from '../../domain/item';
import type { ItemDraft } from '../../domain/new-item';
import {
	addItemSchema,
	type AddItemValues,
	initialValues,
	MAX_PHOTOS,
} from './add-item-form';
import { ItemFields } from './ItemFields';
import { useAddItem } from './useAddItem';

type AddItemFormProps = {
	/** Null when the owner fills everything. */
	found: FoundReference | null;
	onAdded: (item: Item) => void;
	onBack: () => void;
};

/** The photos first, then the rest. */
export function AddItemForm({ found, onAdded, onBack }: AddItemFormProps) {
	const { t } = useTranslation();
	const { currentUnit: unit } = useSizeUnitStore();
	const addItem = useAddItem();
	const [step, setStep] = useState<'photos' | 'details'>('photos');
	const [isTyping, setIsTyping] = useState(false);

	const form = useForm<AddItemValues, unknown, ItemDraft>({
		resolver: zodResolver(addItemSchema(unit, found)),
		mode: 'onSubmit',
		reValidateMode: 'onBlur',
		shouldFocusError: false,
		defaultValues: initialValues(found),
	});
	const { errors, isSubmitting } = form.formState;
	const photos = useWatch({ control: form.control, name: 'photos' });

	const { root, ...fieldErrors } = errors;
	const messages = Object.values(fieldErrors).map(({ message }) => message);
	const error =
		messages.length > 1
			? 'ui.errors.global'
			: (messages[0] ?? root?.message);

	const submit = form.handleSubmit(async (draft) => {
		try {
			onAdded(await addItem(draft));
		} catch {
			form.setError('root', {
				message: 'collection.modal.form.errors.sneaker.error',
			});
		}
	});

	const showDetails = async () => {
		if (await form.trigger('photos')) setStep('details');
	};

	if (step === 'photos') {
		return (
			<View className="flex-1">
				<View className="flex-1 p-4">
					<View className="mb-6">
						<Text className="font-open-sans-bold text-xl text-center mb-2 text-gray-900">
							{t('collection.modal.titles.addImages')}
						</Text>
						<Text className="font-open-sans text-center text-gray-600">
							{t('collection.modal.descriptions.addImages')}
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
							maxImages={MAX_PHOTOS}
						/>
						<ErrorMsg content={error && t(error)} display />
					</View>
				</View>

				<View className="flex-row justify-between w-full pb-6">
					<BackButton onPressAction={onBack} />
					<NextButton
						content={t('collection.actions.next')}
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
							{photos.map(({ uri }) => (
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
						onTyping={setIsTyping}
					/>
				</View>
			</KeyboardAwareScrollView>

			<View className="flex-row justify-between w-full pb-6">
				<BackButton onPressAction={() => setStep('photos')} />
				<NextButton
					content={t('collection.actions.add')}
					onPressAction={submit}
					disabled={isSubmitting}
					testID="add"
				/>
			</View>
		</View>
	);
}
