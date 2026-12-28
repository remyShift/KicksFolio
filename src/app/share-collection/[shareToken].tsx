import { View } from 'react-native';

import {
	Redirect,
	router,
	useLocalSearchParams,
	useSegments,
} from 'expo-router';

import { ItemSheet } from '@/composition/item-sheet/ItemSheet';
import { SharedCollectionProfile } from '@/composition/profile/SharedCollectionProfile';
import { useMyProfile } from '@/modules/account';
import { SharedCollectionView } from '@/modules/sharing';

export default function SharedCollectionScreen() {
	const { shareToken } = useLocalSearchParams<{ shareToken: string }>();
	const profile = useMyProfile();
	const isOnTop = useSegments()[0] === 'share-collection';

	if (profile) {
		// A redirect shown while the login still covers this screen is never followed.
		if (!isOnTop) return null;
		return (
			<Redirect
				// The search is under it, to go back to.
				withAnchor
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
			<ItemSheet />
		</View>
	);
}
