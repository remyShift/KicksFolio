import {
	type Control,
	type FieldPath,
	type FieldValues,
	useController,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { Image } from 'expo-image';

import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { useAskPictures } from '../photos/use-ask-pictures';

type PictureInputProps<Values extends FieldValues> = {
	name: FieldPath<Values>;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	control: Control<Values, any, any>;
	label?: string;
};

/** A round picture, as in a profile. */
export function PictureInput<Values extends FieldValues>({
	name,
	control,
	label,
}: PictureInputProps<Values>) {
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
			<Text className="font-open-sans-bold text-lg text-gray-900">
				{label}
			</Text>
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
					<MaterialIcons name="add-a-photo" size={32} color="white" />
				)}
			</Pressable>
		</View>
	);
}
