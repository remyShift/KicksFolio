import { Linking, Pressable, View } from 'react-native';

import { Icon } from '@/ui/Icon';

export function InstagramLink({ username }: { username: string }) {
	return (
		<View className="flex-row justify-center gap-2">
			<Pressable
				onPress={() =>
					Linking.openURL(`https://instagram.com/${username}`)
				}
				testID="instagram-link"
			>
				<Icon name="instagram" size={26} tone="primary" />
			</Pressable>
		</View>
	);
}
