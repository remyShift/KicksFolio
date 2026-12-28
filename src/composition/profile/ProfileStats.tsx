import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { FollowButton } from '@/modules/social';
import { useFormatPrice } from '@/platform/preferences/price';

import type { ProfileOwner } from './profile-owner';

type ProfileStatsProps = {
	owner: ProfileOwner;
	itemsCount: number;
	totalValue: number;
	canFollow: boolean;
};

export default function ProfileStats({
	owner,
	itemsCount,
	totalValue,
	canFollow,
}: ProfileStatsProps) {
	const { t } = useTranslation();
	const formatPrice = useFormatPrice();

	return (
		<View className="flex justify-center">
			<View className="flex-row gap-2">
				<View className="p-3 rounded-lg">
					<Text
						className="font-open-sans-bold text-xl text-gray-900"
						testID="sneakers-count"
					>
						{itemsCount}
					</Text>
					<Text className="font-open-sans text-base">
						{t('collection.stats.sneakers')}
					</Text>
				</View>

				{owner.followers !== undefined && (
					<View className="p-3 rounded-lg">
						<Text className="font-open-sans-bold text-xl text-gray-900">
							{owner.followers}
						</Text>
						<Text className="font-open-sans text-base">
							{t('social.followers')}
						</Text>
					</View>
				)}

				{owner.following !== undefined && (
					<View className="p-3 rounded-lg">
						<Text className="font-open-sans-bold text-xl text-gray-900">
							{owner.following}
						</Text>
						<Text className="font-open-sans text-base">
							{t('social.following')}
						</Text>
					</View>
				)}
			</View>

			<View className="p-3 rounded-lg">
				<Text className="font-open-sans-bold text-xl text-gray-900">
					{formatPrice(totalValue)}
				</Text>
				<Text className="font-open-sans text-base">
					{t('ui.labels.value')}
				</Text>
			</View>

			{canFollow && <FollowButton collectorId={owner.id} />}
		</View>
	);
}
