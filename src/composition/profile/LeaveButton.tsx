import { Pressable, View } from 'react-native';

import { Icon } from '@/ui/Icon';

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
				<Icon name="back" />
			</Pressable>
		</View>
	);
}
