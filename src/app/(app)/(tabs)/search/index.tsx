import { View } from 'react-native';

import { router } from 'expo-router';

import { CollectorSearch } from '@/modules/social';

export default function SearchScreen() {
	return (
		<View className="flex-1 bg-background pt-32">
			<CollectorSearch
				onOpen={(collectorId) =>
					router.push(`/(app)/(tabs)/search/${collectorId}`)
				}
			/>
		</View>
	);
}
