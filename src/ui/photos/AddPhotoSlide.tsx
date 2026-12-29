import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { AppText } from '../AppText';
import { Icon } from '../Icon';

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
			className="h-full rounded-lg border-2 border-dashed border-ink-faint bg-fill items-center justify-center"
			accessibilityRole="button"
		>
			<Icon name="add-photo" size={32} tone="ink-muted" />
			<AppText tone="ink-soft" className="mt-2">
				{t('collection.photos.add')}
			</AppText>
		</Pressable>
	);
}
