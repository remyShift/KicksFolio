import { useCallback } from 'react';

import { TouchableOpacity } from 'react-native';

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
		<TouchableOpacity
			className="p-4"
			onPress={handleMenuPress}
			testID="menu-button"
		>
			<Icon name="settings" />
		</TouchableOpacity>
	);
}
