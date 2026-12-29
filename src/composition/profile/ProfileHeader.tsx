import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DisplayToggle } from '@/modules/collection';
import { Title } from '@/ui/Title';

import { LeaveButton } from './LeaveButton';
import type { ProfileOwner } from './profile-owner';
import ProfileInfo from './ProfileInfo';
import SettingsButton from './SettingsButton';
import ShareButton from './ShareButton';

type ProfileHeaderProps = {
	owner: ProfileOwner;
	isMine: boolean;
	isVisitor: boolean;
	itemsCount: number;
	totalValue: number;
	showBackButton: boolean;
	showSettingsButton: boolean;
	onShare?: () => void;
};

export default function ProfileHeader({
	owner,
	isMine,
	isVisitor,
	itemsCount,
	totalValue,
	showBackButton,
	showSettingsButton,
	onShare,
}: ProfileHeaderProps) {
	const { t } = useTranslation();

	return (
		<View className="flex gap-16 mb-8">
			<View className="flex gap-12">
				<View testID="profile-header">
					{showBackButton && <LeaveButton />}
					<View className="absolute right-0 top-0 z-50 flex-row items-center">
						{onShare && <ShareButton onPress={onShare} />}
						{showSettingsButton && (
							<SettingsButton isAnonymousUser={isVisitor} />
						)}
					</View>
				</View>
				<ProfileInfo
					owner={owner}
					isVisitor={isVisitor}
					itemsCount={itemsCount}
					totalValue={totalValue}
				/>
			</View>
			{itemsCount > 0 && (
				<View className="flex-row items-center">
					<Title
						content={t(
							`collection.pages.titles.${isMine ? 'collection' : 'theirs'}`
						)}
					/>
					<DisplayToggle />
				</View>
			)}
		</View>
	);
}
