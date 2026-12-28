import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { FollowButton } from '@/modules/social';
import { useCurrencyStore } from '@/store/useCurrencyStore';
import { ProfileUser } from '@/types/user';

interface ProfileStatsProps {
	sneakersCount: number;
	totalValue: number;
	user: ProfileUser;
	canFollow: boolean;
}

export default function ProfileStats({
	sneakersCount,
	totalValue,
	user,
	canFollow,
}: ProfileStatsProps) {
	const { t } = useTranslation();
	const { convertAndFormatdPrice } = useCurrencyStore();

	return (
		<View className="flex justify-center">
			<View className="flex-row gap-2">
				<View className="p-3 rounded-lg">
					<Text
						className="font-open-sans-bold text-xl text-gray-900"
						testID="sneakers-count"
					>
						{sneakersCount}
					</Text>
					<Text className="font-open-sans text-base">
						{t('collection.stats.sneakers')}
					</Text>
				</View>

				{user.followers_count !== undefined && (
					<View className="p-3 rounded-lg">
						<Text className="font-open-sans-bold text-xl text-gray-900">
							{user.followers_count}
						</Text>
						<Text className="font-open-sans text-base">
							{t('social.followers')}
						</Text>
					</View>
				)}

				{user.following_count !== undefined && (
					<View className="p-3 rounded-lg">
						<Text className="font-open-sans-bold text-xl text-gray-900">
							{user.following_count}
						</Text>
						<Text className="font-open-sans text-base">
							{t('social.following')}
						</Text>
					</View>
				)}
			</View>

			<View className="p-3 rounded-lg">
				<Text className="font-open-sans-bold text-xl text-gray-900">
					{convertAndFormatdPrice(totalValue)}
				</Text>
				<Text className="font-open-sans text-base">
					{t('ui.labels.value')}
				</Text>
			</View>

			{canFollow && <FollowButton collectorId={user.id} />}
		</View>
	);
}
