import { View } from 'react-native';

import { Image } from 'expo-image';

import { Icon } from '@/ui/Icon';
import { useColors } from '@/ui/theme/use-colors';

export default function ProfileAvatar({
	profilePictureUrl,
}: {
	profilePictureUrl: string | null;
}) {
	const colors = useColors();

	return profilePictureUrl ? (
		<View className="w-24 h-24 rounded-full">
			<Image
				source={{
					uri: profilePictureUrl,
				}}
				style={{
					width: '100%',
					height: '100%',
					borderRadius: 100,
					borderWidth: 2,
					borderColor: colors.primary,
				}}
				contentFit="cover"
				contentPosition="center"
				cachePolicy="memory-disk"
			/>
		</View>
	) : (
		<View className="w-24 h-24 bg-fill-strong border-2 border-ink-faint rounded-full items-center justify-center">
			<Icon name="collector" size={40} tone="on-primary" />
		</View>
	);
}
