import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import FollowButton from '@/components/ui/buttons/FollowButton';
import { useCurrencyStore } from '@/store/useCurrencyStore';
import { ProfileUser } from '@/types/user';

interface ProfileStatsProps {
	sneakersCount: number;
	totalValue: number;
	user: ProfileUser;
	isOwnProfile: boolean;
	handleFollowToggle?: () => Promise<void>;
	isFollowLoading: boolean;
	isAnonymousUser?: boolean;
}

export default function ProfileStats(props: ProfileStatsProps) {
	const {
		sneakersCount,
		totalValue,
		user,
		isOwnProfile = false,
		handleFollowToggle,
		isFollowLoading = false,
		isAnonymousUser = false,
	} = props;
	const { t } = useTranslation();
	const { convertAndFormatdPrice } = useCurrencyStore();

	const isFollowing = !isOwnProfile && (user.is_following ?? false);
	const buttonColor = isFollowing ? 'bg-gray-300' : 'bg-primary';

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

			{!isOwnProfile && handleFollowToggle && !isAnonymousUser && (
				<FollowButton
					onPressAction={handleFollowToggle}
					backgroundColor={buttonColor}
					isDisabled={isFollowLoading}
					testID="follow-button"
					isFollowing={isFollowing}
				/>
			)}
		</View>
	);
}
