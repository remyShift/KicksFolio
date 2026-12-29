import type { ReactNode } from 'react';

import { View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';

/** What they cover above the keyboard, where a field would be hidden. */
export const BUTTONS_HEIGHT = 50;
/** Under them. The keyboard covers it. */
const MARGIN = 24;
/** More than any keyboard: they may reach their place a moment before it. */
const BACKGROUND_HEIGHT = 500;

type ButtonsAboveKeyboardProps = {
	/** When false, the keyboard covers them. */
	isRaised?: boolean;
	children: ReactNode;
};

/** The buttons at the bottom of a form, which go up with the keyboard. */
export function ButtonsAboveKeyboard({
	isRaised = true,
	children,
}: ButtonsAboveKeyboardProps) {
	return (
		<KeyboardStickyView enabled={isRaised} offset={{ opened: MARGIN }}>
			<View
				className="flex-row justify-between w-full bg-background"
				style={{ paddingBottom: MARGIN }}
			>
				{children}
				<View
					className="absolute left-0 right-0 bg-background"
					style={{
						bottom: -BACKGROUND_HEIGHT,
						height: BACKGROUND_HEIGHT,
					}}
					testID="under-buttons"
				/>
			</View>
		</KeyboardStickyView>
	);
}
