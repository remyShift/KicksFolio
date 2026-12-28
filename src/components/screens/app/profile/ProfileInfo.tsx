import { Text, View } from 'react-native';

import { useSession } from '@/contexts/authContext';
import { useCollector } from '@/modules/social';
import { ProfileUser } from '@/types/user';
import { toProfileUser } from '@/utils/profileUtils';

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
	const canFollow = !isOwnProfile && !isAnonymousUser;
	// A shared link does not give the counts: who has an account reads them.
	const { data: collector } = useCollector(isAnonymousUser ? null : user.id);
	const read = collector && toProfileUser(collector);
	// The rest of my own profile comes with the session, which knows my edits.
	const displayUser =
		isOwnProfile && read
			? {
					...user,
					followers_count: read.followers_count,
					following_count: read.following_count,
				}
			: (read ?? user);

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
				canFollow={canFollow}
			/>
		</View>
	);
}
