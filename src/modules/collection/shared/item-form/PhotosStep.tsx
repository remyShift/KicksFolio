import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, Text, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { BackButton } from '@/ui/buttons/BackButton';
import { NextButton } from '@/ui/buttons/NextButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { PhotoCarousel } from '@/ui/photos/PhotoCarousel';

import type { ItemFormApi } from './ItemFields';

const MAX_PICTURES = 3;

type PhotosStepProps = {
	form: ItemFormApi;
	hasReferencePicture: boolean;
	error?: string;
	texts: {
		photosTitle: string;
		photosDescription: string;
		showDetails: string;
	};
	onBack: () => void;
	onDone: () => void;
};

export function PhotosStep({
	form,
	hasReferencePicture,
	error,
	texts,
	onBack,
	onDone,
}: PhotosStepProps) {
	const photos = useWatch({ control: form.control, name: 'photos' });

	const showDetails = async () => {
		if (await form.trigger('photos')) onDone();
	};

	return (
		<View className="flex-1">
			<View className="flex-1 p-4">
				<View className="mb-6">
					<AppText variant="heading" className="text-center mb-2">
						{texts.photosTitle}
					</AppText>
					<Text className="font-open-sans text-center text-ink-soft">
						{texts.photosDescription}
					</Text>
				</View>

				<View className="flex-1 justify-center gap-4">
					<PhotoCarousel
						photos={photos}
						height={190}
						edition={{
							max: MAX_PICTURES - (hasReferencePicture ? 1 : 0),
							onChange: (changed) => {
								form.setValue('photos', changed, {
									shouldDirty: true,
								});
								form.clearErrors('photos');
							},
						}}
					/>
					<ErrorMessage content={error} />
				</View>
			</View>

			<View className="flex-row justify-between w-full pb-6">
				<BackButton onPress={onBack} />
				<NextButton
					content={texts.showDetails}
					onPress={showDetails}
					testID="next-to-details"
				/>
			</View>
		</View>
	);
}

type ThumbnailsProps = {
	form: ItemFormApi;
	/** Shown with the photos, but not one of them. */
	referencePicture: string | null;
	onEdit: () => void;
};

/** The photos, once chosen. */
export function Thumbnails({
	form,
	referencePicture,
	onEdit,
}: ThumbnailsProps) {
	const { t } = useTranslation();
	const photos = useWatch({ control: form.control, name: 'photos' });
	const pictures = referencePicture
		? [{ uri: referencePicture, isWhole: true }, ...photos]
		: photos;

	return (
		<View className="mb-4">
			<View className="flex-row justify-between items-center mb-2">
				<AppText variant="label">
					{t('collection.modal.titles.selectedImages')}
				</AppText>
				<Pressable
					onPress={onEdit}
					className="flex-row items-center gap-2 bg-surface-muted px-3 py-1 rounded-md border border-primary"
					accessibilityRole="button"
				>
					<Icon name="edit" size={16} tone="primary" />
					<AppText variant="label-small" tone="primary">
						{t('collection.modal.buttons.editImages')}
					</AppText>
				</Pressable>
			</View>
			<View className="flex-row gap-2">
				{pictures.map(({ uri, isWhole }) => (
					<Image
						key={uri}
						source={{ uri }}
						className="w-28 h-20 rounded-md"
						resizeMode={isWhole ? 'contain' : 'cover'}
						testID="thumbnail"
					/>
				))}
			</View>
		</View>
	);
}
