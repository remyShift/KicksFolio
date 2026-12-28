import { Pressable, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { goBackOr } from '@/platform/go-back-or';

/** Back to the screen that opened this profile. */
export function LeaveButton() {
	return (
		<View>
			<Pressable
				className="p-4 absolute left-0 -top-0 z-50"
				onPress={() => goBackOr('/(app)/(tabs)/search')}
				testID="leave-button"
			>
				<Ionicons name="arrow-back" size={24} color="black" />
			</Pressable>
		</View>
	);
}
