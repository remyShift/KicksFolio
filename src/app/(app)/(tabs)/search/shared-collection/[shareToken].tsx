import { View } from 'react-native';

import { useLocalSearchParams } from 'expo-router';

import { SharedCollectionProfile } from '@/composition/profile/SharedCollectionProfile';
import { useLeaveProfile } from '@/composition/profile/use-leave-profile';
import { SharedCollectionView } from '@/modules/sharing';

export default function SharedCollectionScreen() {
	const { shareToken } = useLocalSearchParams<{ shareToken: string }>();
	const leaveProfile = useLeaveProfile();

	return (
		<View className="flex-1 bg-background">
			<SharedCollectionView
				token={shareToken}
				onLeave={leaveProfile}
				renderCollection={(collection, refresh) => (
					<SharedCollectionProfile
						collection={collection}
						isVisitor={false}
						{...refresh}
					/>
				)}
			/>
		</View>
	);
}
