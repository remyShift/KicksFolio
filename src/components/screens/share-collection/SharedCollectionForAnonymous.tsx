import { View } from 'react-native';

import ProfileDisplayContainer from '@/components/screens/app/profile/ProfileDisplayContainer';
import { Item } from '@/modules/collection';
import { SharedCollectionData } from '@/types/sharing';

export function SharedCollectionForAnonymous({
	collectionData,
	loading,
	onRefresh,
	items,
}: {
	collectionData: SharedCollectionData;
	loading: boolean;
	onRefresh: () => Promise<void>;
	items: Item[];
}) {
	return (
		<View className="flex-1 bg-background">
			<ProfileDisplayContainer
				user={collectionData.user_data}
				items={items}
				refreshing={loading}
				onRefresh={onRefresh}
				showBackButton={false}
				isAnonymousUser={true}
				showSettingsButton={true}
				showAnonymousMessage={true}
				isSharedCollection={true}
			/>
		</View>
	);
}
