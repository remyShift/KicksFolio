import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import MaterialIcons from '@expo/vector-icons/MaterialIcons';

type AddPhotoSlideProps = {
	width: number;
	onPress: () => void;
};

export function AddPhotoSlide({ width, onPress }: AddPhotoSlideProps) {
	const { t } = useTranslation();

	return (
		<Pressable
			onPress={onPress}
			style={{ width }}
			className="h-full rounded-lg border-2 border-dashed border-gray-400 bg-gray-200 items-center justify-center"
			accessibilityRole="button"
		>
			<MaterialIcons name="add-a-photo" size={32} color="gray" />
			<Text className="text-sm text-gray-600 mt-2 font-open-sans">
				{t('collection.photos.add')}
			</Text>
		</Pressable>
	);
}
