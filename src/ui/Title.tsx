import { Text, View } from 'react-native';

import { Image } from 'expo-image';

import { useColors } from './theme/use-colors';

type TitleProps = {
	content: string;
	isCentered?: boolean;
	/** On the right, as for a brand. */
	logo?: number;
};

/** Written twice: large and faint behind, then to be read. */
export function Title({ content, isCentered = false, logo }: TitleProps) {
	const colors = useColors();

	return (
		<View className="w-full flex justify-center overflow-hidden px-6">
			<Text className="font-syne-extrabold w-[200%] text-4xl text-primary opacity-15 absolute">
				{content.toUpperCase()}
			</Text>
			<View className="flex-row justify-between items-center">
				<Text
					className={`flex-1 font-syne-extrabold text-lg text-ink ${isCentered ? 'text-center' : ''}`}
				>
					{content}
				</Text>
				{logo && (
					<Image
						source={logo}
						tintColor={colors.ink}
						testID="brand-logo"
						style={{ width: 32, height: 32, borderRadius: 3 }}
						contentFit="contain"
						contentPosition="center"
						cachePolicy="memory-disk"
					/>
				)}
			</View>
		</View>
	);
}
