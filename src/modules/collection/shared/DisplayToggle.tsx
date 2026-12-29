import { TouchableOpacity, View } from 'react-native';

import {
	setPreference,
	usePreferences,
} from '@/platform/preferences/preferences';
import { Icon } from '@/ui/Icon';
import { useColors } from '@/ui/theme/use-colors';

const MODES = [
	{ mode: 'cards', icon: 'cards' },
	{ mode: 'list', icon: 'list' },
] as const;

/** Goes from cards to a list, and back. */
export function DisplayToggle() {
	const colors = useColors();
	const current = usePreferences(({ displayMode }) => displayMode);

	return (
		<View className="flex-row bg-surface-muted rounded-lg overflow-hidden absolute right-5">
			{MODES.map(({ mode, icon }) => (
				<TouchableOpacity
					key={mode}
					style={{
						backgroundColor:
							mode === current ? colors.primary : 'transparent',
						paddingHorizontal: 16,
						paddingVertical: 8,
					}}
					onPress={() => void setPreference('displayMode', mode)}
					activeOpacity={0.7}
					hitSlop={10}
				>
					<Icon
						name={icon}
						size={20}
						tone={mode === current ? 'on-primary' : 'ink-muted'}
					/>
				</TouchableOpacity>
			))}
		</View>
	);
}
