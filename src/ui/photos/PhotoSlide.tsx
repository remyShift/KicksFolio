import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';

import { Image } from 'expo-image';

import MaterialIcons from '@expo/vector-icons/MaterialIcons';

type PhotoSlideProps = {
	uri: string;
	/** What it shows, for those who cannot see it. */
	label: string;
	width: number;
	/** Without them, the photo is only shown. */
	edition?: { onReplace: () => void; onRemove: () => void };
};

export function PhotoSlide({ uri, label, width, edition }: PhotoSlideProps) {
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
				className="w-full h-full"
				accessibilityLabel={label}
				accessibilityHint={
					edition ? t('collection.photos.replace') : undefined
				}
			>
				<Image
					source={{ uri }}
					style={{ width: '100%', height: '100%', borderRadius: 8 }}
					cachePolicy="memory-disk"
					contentFit="cover"
					contentPosition="center"
				/>
			</Pressable>

			{edition && (
				<Pressable
					onPress={askToRemove}
					className="absolute top-2 left-2 bg-red-500 rounded-full w-8 h-8 items-center justify-center"
					accessibilityRole="button"
					accessibilityLabel={t('collection.photos.removeTitle')}
				>
					<MaterialIcons name="delete" size={18} color="white" />
				</Pressable>
			)}
		</View>
	);
}
