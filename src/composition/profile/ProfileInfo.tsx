import { Text, View } from 'react-native';

import { useMyProfile } from '@/modules/account';
import { useCollector } from '@/modules/social';

import { InstagramLink } from './InstagramLink';
import type { ProfileOwner } from './profile-owner';
import ProfileAvatar from './ProfileAvatar';
import ProfileStats from './ProfileStats';

type ProfileInfoProps = {
	owner: ProfileOwner;
	isVisitor: boolean;
	itemsCount: number;
	totalValue: number;
};

export default function ProfileInfo({
	owner,
	isVisitor,
	itemsCount,
	totalValue,
}: ProfileInfoProps) {
	const isMine = useMyProfile()?.id === owner.id;
	// A shared link does not give the counts: who has an account reads them.
	const { data: collector } = useCollector(isVisitor ? null : owner.id);
	// The rest of my own profile comes with my account, which knows my edits.
	const shown =
		isMine && collector
			? {
					...owner,
					followers: collector.followers,
					following: collector.following,
				}
			: (collector ?? owner);

	return (
		<View
			className="flex flex-row gap-4 items-center justify-center"
			testID="profile-info"
		>
			<View className="flex-col items-center justify-center">
				<ProfileAvatar profilePictureUrl={shown.pictureUrl} />

				<View className="flex gap-1">
					<Text className="font-open-sans text-base text-primary text-center">
						@{shown.username}
					</Text>
					{shown.instagram && (
						<InstagramLink username={shown.instagram} />
					)}
				</View>
			</View>

			<ProfileStats
				owner={shown}
				itemsCount={itemsCount}
				totalValue={totalValue}
				canFollow={!isMine && !isVisitor}
			/>
		</View>
	);
}
