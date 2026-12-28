import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import SettingsButton from '@/components/ui/buttons/SettingsButton';
import ShareButton from '@/components/ui/buttons/ShareButton';
import ToggleDisplayState from '@/components/ui/buttons/ToggleDisplayState';
import Title from '@/components/ui/text/Title';
import { useSession } from '@/contexts/authContext';
import { ProfileUser } from '@/types/user';

import BackToSearchButton from '../search/BackToSearchButton';
import ProfileInfo from './ProfileInfo';

interface ProfileHeaderProps {
	user: ProfileUser;
	sneakersCount: number;
	totalValue: number;
	showBackButton: boolean;
	onSharePress: () => void;
	isAnonymousUser: boolean;
	showSettingsButton: boolean;
	isSharedCollection: boolean;
}

export default function ProfileHeader({
	user,
	sneakersCount,
	totalValue,
	showBackButton,
	onSharePress,
	isAnonymousUser,
	showSettingsButton,
	isSharedCollection,
}: ProfileHeaderProps) {
	const { t } = useTranslation();
	const { user: currentUser } = useSession();

	const hasSneakers = sneakersCount > 0;
	const isOwner = user.id === currentUser?.id;
	const canShare =
		isOwner && hasSneakers && !isAnonymousUser && !isSharedCollection;

	return (
		<View className="flex gap-16 mb-8">
			<View className="flex gap-12">
				{showBackButton && <BackToSearchButton />}
				{canShare && <ShareButton onPress={onSharePress} />}
				{showSettingsButton && (
					<SettingsButton isAnonymousUser={isAnonymousUser} />
				)}
				<ProfileInfo
					user={user}
					isAnonymousUser={isAnonymousUser}
					sneakersCount={sneakersCount}
					totalValue={totalValue}
				/>
			</View>
			{hasSneakers && (
				<View className="flex-row items-center">
					<Title
						content={t(
							`collection.pages.titles.${isOwner ? 'collection' : 'theirs'}`
						)}
					/>
					<ToggleDisplayState />
				</View>
			)}
		</View>
	);
}
