import { useTranslation } from 'react-i18next';
import { Text, TouchableOpacity, View } from 'react-native';

import { Image } from 'expo-image';

import Feather from '@expo/vector-icons/Feather';

import type { Collector } from '../../domain/collector';

type CollectorRowProps = {
	collector: Collector;
	onPress: () => void;
};

export function CollectorRow({ collector, onPress }: CollectorRowProps) {
	const { t } = useTranslation();
	const { username, pictureUrl, followers, following, isFollowed } =
		collector;

	return (
		<TouchableOpacity
			className="flex-row items-center p-4 bg-white"
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={username}
		>
			<View className="mr-4">
				{pictureUrl ? (
					<Image
						source={{ uri: pictureUrl }}
						style={{ width: 50, height: 50, borderRadius: 25 }}
						contentFit="cover"
						cachePolicy="memory-disk"
					/>
				) : (
					<View className="w-12 h-12 bg-gray-300 rounded-full items-center justify-center">
						<Feather name="user" size={24} color="#666" />
					</View>
				)}
			</View>

			<View className="flex-1">
				<View className="flex-row items-center gap-2">
					<Text className="font-open-sans-bold text-lg text-gray-900">
						{username}
					</Text>
					{isFollowed && (
						<View className="bg-primary/10 px-2 py-1 rounded-full">
							<Text className="font-open-sans-bold text-xs text-primary">
								{t('social.following')}
							</Text>
						</View>
					)}
				</View>
				<Text className="font-open-sans text-sm text-gray-600">
					@{username}
				</Text>
				<View className="flex-row gap-2">
					<Text className="font-open-sans text-xs text-gray-500">
						{followers} {t('social.followers')}
					</Text>
					<Text className="font-open-sans text-xs text-gray-500">
						{following} {t('social.following')}
					</Text>
				</View>
			</View>

			<Feather name="chevron-right" size={20} color="#666" />
		</TouchableOpacity>
	);
}
