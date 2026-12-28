import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import Title from '@/components/ui/text/Title';
import { DisplayToggle } from '@/modules/collection';

import BackToSearchButton from './BackToSearchButton';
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
				{showBackButton && <BackToSearchButton />}
				{onShare && <ShareButton onPress={onShare} />}
				{showSettingsButton && (
					<SettingsButton isAnonymousUser={isVisitor} />
				)}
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
