import { View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';

import { SharedCollectionProfile } from '@/composition/profile/SharedCollectionProfile';
import { SharedCollectionView } from '@/modules/sharing';

export default function SharedCollectionScreen() {
	const { shareToken } = useLocalSearchParams<{ shareToken: string }>();

	return (
		<View className="flex-1 bg-background">
			<SharedCollectionView
				token={shareToken}
				onLeave={() => router.push('/search')}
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
