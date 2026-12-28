import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { Image } from 'expo-image';

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import OrangeShadow from '@/components/ui/cards/OrangeShadow';

type PictureCardProps = {
	title: string;
	pictureUrl?: string;
	/** Short text next to the title. */
	label?: string;
	onPress: () => void;
};

export function PictureCard({
	title,
	pictureUrl,
	label,
	onPress,
}: PictureCardProps) {
	const { t } = useTranslation();

	return (
		<View className="relative">
			<OrangeShadow />
			<Pressable
				className="bg-white rounded-md p-3 gap-2 w-80"
				onPress={onPress}
				testID="picture-card"
				hitSlop={10}
				android_ripple={{ color: '#f3f4f6', borderless: false }}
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
							contentFit="cover"
							contentPosition="center"
							cachePolicy="memory-disk"
							transition={200}
						/>
					) : (
						<View
							className="w-full h-45 bg-gray-200 rounded-lg flex items-center justify-center"
							style={{ minHeight: 150 }}
						>
							<MaterialCommunityIcons
								name="shoe-sneaker"
								size={48}
								color="#9CA3AF"
							/>
							<Text className="text-gray-500 mt-2 text-sm">
								{t('ui.labels.noPicture')}
							</Text>
						</View>
					)}

					<View className="flex flex-row justify-between items-center px-1">
						<Text
							className="font-open-sans-bold text-lg flex-1 mr-2 flex-shrink text-gray-900"
							numberOfLines={1}
							ellipsizeMode="tail"
						>
							{title}
						</Text>
						{label && (
							<Text className="text-primary font-open-sans-bold text-lg flex-shrink-0">
								{label}
							</Text>
						)}
					</View>
				</View>
			</Pressable>
		</View>
	);
}
