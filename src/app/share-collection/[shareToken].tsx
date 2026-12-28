import { View } from 'react-native';

import {
	Redirect,
	router,
	useLocalSearchParams,
	useSegments,
} from 'expo-router';

import SneakersModalWrapper from '@/components/screens/app/SneakersModalWrapper';
import { SharedCollectionProfile } from '@/composition/SharedCollectionProfile';
import { useSession } from '@/contexts/authContext';
import { SharedCollectionView } from '@/modules/sharing';

export default function SharedCollectionScreen() {
	const { shareToken } = useLocalSearchParams<{ shareToken: string }>();
	const { user } = useSession();
	const isOnTop = useSegments()[0] === 'share-collection';

	if (user) {
		// A redirect shown while the login still covers this screen is never followed.
		if (!isOnTop) return null;
		return (
			<Redirect
				href={`/(app)/(tabs)/search/shared-collection/${shareToken}`}
			/>
		);
	}

	return (
		<View className="flex-1 bg-background">
			<SharedCollectionView
				token={shareToken}
				onLeave={() => router.push('/(auth)/login')}
				renderCollection={(collection, refresh) => (
					<SharedCollectionProfile
						collection={collection}
						isVisitor={true}
						{...refresh}
					/>
				)}
			/>
			<SneakersModalWrapper />
		</View>
	);
}
