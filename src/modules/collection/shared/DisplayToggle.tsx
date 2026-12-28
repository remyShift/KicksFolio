import { TouchableOpacity, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { useDisplayMode } from './display-mode';

const MODES = [
	{ mode: 'cards', icon: 'grid' },
	{ mode: 'list', icon: 'list' },
] as const;

/** Goes from cards to a list, and back. */
export function DisplayToggle() {
	const current = useDisplayMode(({ mode }) => mode);

	return (
		<View className="flex-row bg-gray-100 rounded-lg overflow-hidden absolute right-5">
			{MODES.map(({ mode, icon }) => (
				<TouchableOpacity
					key={mode}
					style={{
						backgroundColor:
							mode === current ? '#F27329' : 'transparent',
						paddingHorizontal: 16,
						paddingVertical: 8,
					}}
					onPress={() => useDisplayMode.setState({ mode })}
					activeOpacity={0.7}
					hitSlop={10}
				>
					<Ionicons
						name={icon}
						size={20}
						color={mode === current ? 'white' : 'gray'}
					/>
				</TouchableOpacity>
			))}
		</View>
	);
}
