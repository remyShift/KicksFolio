import {
	type Control,
	type FieldPath,
	type FieldValues,
	useController,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Image } from 'expo-image';

import { AppText } from '../AppText';
import { Icon } from '../Icon';
import { useAskPictures } from '../photos/use-ask-pictures';

type PictureFieldProps<Values extends FieldValues> = {
	name: FieldPath<Values>;
	// biome-ignore lint/suspicious/noExplicitAny: a field works in any form, whatever its context and its output.
	control: Control<Values, any, any>;
	label?: string;
};

/** A round picture, as in a profile. */
export function PictureField<Values extends FieldValues>({
	name,
	control,
	label,
}: PictureFieldProps<Values>) {
	const { t } = useTranslation();
	const askPictures = useAskPictures();
	const {
		field: { value, onChange },
	} = useController({ name, control });

	const ask = () =>
		askPictures({
			title: t('collection.photos.choose'),
			description: t('collection.photos.chooseDescription'),
			isRound: true,
			onPicked: ([uri]) => onChange(uri),
		});

	return (
		<View className="items-center gap-4">
			<AppText variant="title">{label}</AppText>
			<Pressable
				onPress={ask}
				className="w-[128px] h-[128px] rounded-full bg-primary flex-row items-center justify-center overflow-hidden"
				accessibilityRole="button"
				accessibilityLabel={t('collection.photos.choose')}
			>
				{value ? (
					<Image
						source={{ uri: value }}
						style={{ width: '100%', height: '100%' }}
						contentFit="cover"
						contentPosition="center"
						cachePolicy="memory-disk"
					/>
				) : (
					<Icon name="add-photo" size={32} tone="on-primary" />
				)}
			</Pressable>
		</View>
	);
}
