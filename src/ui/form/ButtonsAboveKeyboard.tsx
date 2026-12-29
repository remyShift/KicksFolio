import type { ReactNode } from 'react';

import { View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';

/** What they cover above the keyboard, where a field would be hidden. */
export const BUTTONS_HEIGHT = 50;
/** Under them. The keyboard covers it. */
const MARGIN = 24;

/** The buttons at the bottom of a form, which go up with the keyboard. */
export function ButtonsAboveKeyboard({ children }: { children: ReactNode }) {
	return (
		<KeyboardStickyView offset={{ opened: MARGIN }}>
			<View
				className="flex-row justify-between w-full bg-background"
				style={{ paddingBottom: MARGIN }}
			>
				{children}
			</View>
		</KeyboardStickyView>
	);
}
