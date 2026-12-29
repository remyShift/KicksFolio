import { useTranslation } from 'react-i18next';
import { TouchableOpacity, View } from 'react-native';

import { Image } from 'expo-image';

import { countForm } from '@/locales/count-form';
import { AppText } from '@/ui/AppText';
import { Icon } from '@/ui/Icon';

import type { Collector } from '../../domain/collector';

const PICTURE = { width: 50, height: 50, borderRadius: 25 };

type CollectorRowProps = {
	collector: Collector;
	onPress: () => void;
};

export function CollectorRow({ collector, onPress }: CollectorRowProps) {
	const { t, i18n } = useTranslation();
	const { username, pictureUrl, followers, following, isFollowed } =
		collector;
	const form = (count: number) => countForm(count, i18n.language);

	return (
		<TouchableOpacity
			className="flex-row items-center p-4 bg-surface"
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={username}
		>
			<View className="mr-4">
				{pictureUrl ? (
					<Image
						source={{ uri: pictureUrl }}
						style={PICTURE}
						testID="collector-picture"
						contentFit="cover"
						cachePolicy="memory-disk"
					/>
				) : (
					<View
						className="bg-fill-strong items-center justify-center"
						style={PICTURE}
						testID="collector-picture"
					>
						<Icon name="collector" tone="ink-muted" />
					</View>
				)}
			</View>

			<View className="flex-1">
				<View className="flex-row items-center gap-2">
					<AppText variant="title">{username}</AppText>
					{isFollowed && (
						<View className="bg-primary/10 px-2 py-1 rounded-full">
							<AppText variant="label-tiny" tone="primary">
								{t('social.isFollowed')}
							</AppText>
						</View>
					)}
				</View>
				<AppText tone="ink-soft">@{username}</AppText>
				<View className="flex-row gap-2">
					<AppText variant="caption" tone="ink-muted">
						{followers} {t(`social.followers.${form(followers)}`)}
					</AppText>
					<AppText variant="caption" tone="ink-muted">
						{following} {t(`social.following.${form(following)}`)}
					</AppText>
				</View>
			</View>

			<Icon name="open-collector" size={20} tone="ink-muted" />
		</TouchableOpacity>
	);
}
