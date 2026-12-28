import { View } from 'react-native';

import { useLocalSearchParams } from 'expo-router';

import { CollectorProfile } from '@/composition/profile/CollectorProfile';
import { useLeaveProfile } from '@/composition/profile/use-leave-profile';
import { CollectorView } from '@/modules/social';

export default function UserProfileScreen() {
	const { userId } = useLocalSearchParams<{ userId: string }>();
	const leaveProfile = useLeaveProfile();

	return (
		<View className="flex-1 bg-background">
			<CollectorView
				collectorId={userId}
				onLeave={leaveProfile}
				renderVisit={(visit) => <CollectorProfile {...visit} />}
			/>
		</View>
	);
}
