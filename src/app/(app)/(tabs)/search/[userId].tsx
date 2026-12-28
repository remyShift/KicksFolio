import { View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';

import { CollectorProfile } from '@/composition/profile/CollectorProfile';
import { CollectorView } from '@/modules/social';

export default function UserProfileScreen() {
	const { userId } = useLocalSearchParams<{ userId: string }>();

	return (
		<View className="flex-1 bg-background">
			<CollectorView
				collectorId={userId}
				onLeave={router.back}
				renderVisit={(visit) => <CollectorProfile {...visit} />}
			/>
		</View>
	);
}
