import { Text, View } from 'react-native';

import { useSession } from '@/contexts/authContext';
import { useUserProfile } from '@/hooks/useUserProfile';
import { ProfileUser } from '@/types/user';

import ProfileAvatar from './ProfileAvatar';
import ProfileStats from './ProfileStats';
import SocialMediaLinks from './SocialMediaLinks';

export interface ProfileInfoProps {
	user: ProfileUser;
	isAnonymousUser?: boolean;
	sneakersCount: number;
	totalValue: number;
}

export default function ProfileInfo(props: ProfileInfoProps) {
	const { user, isAnonymousUser = false, sneakersCount, totalValue } = props;
	const { user: currentUser } = useSession();

	const isOwnProfile = currentUser?.id === user.id;
	// The counts and the follow button of someone else, for who has an account.
	const { userProfile, handleFollowToggle, isFollowLoading } = useUserProfile(
		isOwnProfile || isAnonymousUser ? undefined : user.id
	);
	const displayUser: ProfileUser = isOwnProfile
		? user
		: (userProfile?.userSearch ?? user);

	return (
		<View
			className="flex flex-row gap-4 items-center justify-center"
			testID="profile-info"
		>
			<View className="flex-col items-center justify-center">
				<ProfileAvatar
					profilePictureUrl={displayUser.profile_picture || null}
				/>

				<View className="flex gap-1">
					<Text className="font-open-sans text-base text-primary text-center">
						@{displayUser.username}
					</Text>
					<SocialMediaLinks
						user={displayUser}
						isOwnProfile={isOwnProfile}
					/>
				</View>
			</View>

			<ProfileStats
				sneakersCount={sneakersCount}
				totalValue={totalValue}
				user={displayUser}
				isOwnProfile={isOwnProfile}
				handleFollowToggle={
					userProfile ? handleFollowToggle : undefined
				}
				isFollowLoading={isFollowLoading}
				isAnonymousUser={isAnonymousUser}
			/>
		</View>
	);
}
