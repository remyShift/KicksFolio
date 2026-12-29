import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';

import { Image } from 'expo-image';

import { Icon } from '../Icon';

type PhotoSlideProps = {
	uri: string;
	/** What it shows, for those who cannot see it. */
	label: string;
	width: number;
	/** Shown to its edges. Otherwise it fills the frame, and loses some of them. */
	isWhole?: boolean;
	/** Without them, the photo is only shown. */
	edition?: { onReplace: () => void; onRemove: () => void };
};

export function PhotoSlide({
	uri,
	label,
	width,
	isWhole = false,
	edition,
}: PhotoSlideProps) {
	const { t } = useTranslation();

	const askToRemove = () =>
		Alert.alert(
			t('collection.photos.removeTitle'),
			t('collection.photos.removeDescription'),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{
					text: t('alert.choices.delete'),
					style: 'destructive',
					onPress: edition?.onRemove,
				},
			]
		);

	return (
		<View style={{ width }} onMoveShouldSetResponder={() => true}>
			<Pressable
				onPress={edition?.onReplace}
				disabled={!edition}
				className={`w-full h-full rounded-lg ${isWhole ? 'bg-surface' : ''}`}
				accessibilityLabel={label}
				accessibilityHint={
					edition ? t('collection.photos.replace') : undefined
				}
			>
				<Image
					source={{ uri }}
					style={{ width: '100%', height: '100%', borderRadius: 8 }}
					cachePolicy="memory-disk"
					contentFit={isWhole ? 'contain' : 'cover'}
					testID="photo"
					contentPosition="center"
				/>
			</Pressable>

			{edition && (
				<Pressable
					onPress={askToRemove}
					className="absolute top-2 left-2 bg-danger rounded-full w-8 h-8 items-center justify-center"
					accessibilityRole="button"
					accessibilityLabel={t('collection.photos.removeTitle')}
				>
					<Icon name="delete" size={18} tone="on-primary" />
				</Pressable>
			)}
		</View>
	);
}
