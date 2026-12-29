import { useCallback } from 'react';

import { TouchableOpacity, View } from 'react-native';

import { router } from 'expo-router';

import { Icon } from '@/ui/Icon';

interface SettingsButtonProps {
	isAnonymousUser?: boolean;
}

export default function SettingsButton({
	isAnonymousUser = false,
}: SettingsButtonProps) {
	const handleMenuPress = useCallback(() => {
		if (isAnonymousUser) {
			router.push('/share-collection/anonymous-settings');
		} else {
			router.push('/settings');
		}
	}, [isAnonymousUser]);

	return (
		<View testID="profile-header">
			<TouchableOpacity
				className="p-4 absolute right-0 -top-0  z-50"
				onPress={handleMenuPress}
				testID="menu-button"
			>
				<Icon name="settings" />
			</TouchableOpacity>
		</View>
	);
}
