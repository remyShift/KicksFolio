import { Pressable, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { useLeaveProfile } from './use-leave-profile';

export function LeaveButton() {
	const leaveProfile = useLeaveProfile();

	return (
		<View>
			<Pressable
				className="p-4 absolute left-0 -top-0 z-50"
				onPress={leaveProfile}
				testID="leave-button"
			>
				<Ionicons name="arrow-back" size={24} color="black" />
			</Pressable>
		</View>
	);
}
