import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { countForm } from '@/locales/count-form';
import { FollowButton } from '@/modules/social';
import { useFormatPrice } from '@/platform/preferences/price';
import { AppText } from '@/ui/AppText';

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
	const { t, i18n } = useTranslation();
	const formatPrice = useFormatPrice();
	const form = (count: number) => countForm(count, i18n.language);

	return (
		<View className="flex justify-center">
			<View className="flex-row gap-2">
				<View className="p-3 rounded-lg">
					<AppText variant="heading" testID="sneakers-count">
						{itemsCount}
					</AppText>
					<AppText variant="body">
						{t(`collection.stats.sneakers.${form(itemsCount)}`)}
					</AppText>
				</View>

				{owner.followers !== undefined && (
					<View className="p-3 rounded-lg">
						<AppText variant="heading">{owner.followers}</AppText>
						<AppText variant="body">
							{t(`social.followers.${form(owner.followers)}`)}
						</AppText>
					</View>
				)}

				{owner.following !== undefined && (
					<View className="p-3 rounded-lg">
						<AppText variant="heading">{owner.following}</AppText>
						<AppText variant="body">
							{t(`social.following.${form(owner.following)}`)}
						</AppText>
					</View>
				)}
			</View>

			<View className="p-3 rounded-lg">
				<AppText variant="heading">{formatPrice(totalValue)}</AppText>
				<AppText variant="body">{t('ui.labels.value')}</AppText>
			</View>

			{canFollow && <FollowButton collectorId={owner.id} />}
		</View>
	);
}
