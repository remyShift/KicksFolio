import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Image } from 'expo-image';

import { AppText } from './AppText';
import { Card } from './Card';
import { Icon } from './Icon';

type PictureCardProps = {
	title: string;
	pictureUrl?: string;
	/** For a picture cut out close to its subject. */
	isPictureWhole?: boolean;
	/** Short text next to the title. */
	label?: string;
	onPress: () => void;
};

export function PictureCard({
	title,
	pictureUrl,
	isPictureWhole = false,
	label,
	onPress,
}: PictureCardProps) {
	const { t } = useTranslation();

	return (
		<Card
			className="p-3 gap-2 w-80"
			onPress={onPress}
			testID="picture-card"
			hitSlop={10}
		>
			<View pointerEvents="none">
				{pictureUrl ? (
					<Image
						source={{ uri: pictureUrl }}
						style={{
							width: '100%',
							minHeight: 150,
							flex: 1,
							borderRadius: 8,
						}}
						contentFit={isPictureWhole ? 'contain' : 'cover'}
						testID="card-picture"
						contentPosition="center"
						cachePolicy="memory-disk"
						transition={200}
					/>
				) : (
					<View
						className="w-full bg-fill rounded-lg flex items-center justify-center"
						style={{ minHeight: 150 }}
					>
						<Icon name="sneaker" size={48} tone="ink-faint" />
						<Text className="text-ink-muted mt-2 text-sm">
							{t('ui.labels.noPicture')}
						</Text>
					</View>
				)}

				<View className="flex flex-row justify-between items-center px-1">
					<AppText
						variant="title"
						className="flex-1 mr-2 flex-shrink"
						numberOfLines={1}
						ellipsizeMode="tail"
					>
						{title}
					</AppText>
					{label && (
						<AppText
							variant="title"
							tone="primary"
							className="flex-shrink-0"
						>
							{label}
						</AppText>
					)}
				</View>
			</View>
		</Card>
	);
}
