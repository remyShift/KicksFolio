import { Linking, Pressable, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';

export function InstagramLink({ username }: { username: string }) {
	return (
		<View className="flex-row justify-center gap-2">
			<Pressable
				onPress={() =>
					Linking.openURL(`https://instagram.com/${username}`)
				}
			>
				<Ionicons name="logo-instagram" size={26} color="#F27329" />
			</Pressable>
		</View>
	);
}
