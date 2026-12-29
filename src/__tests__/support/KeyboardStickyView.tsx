import { View, type ViewProps } from 'react-native';

/** The real one needs the native side. What it holds goes up with the keyboard. */
export function KeyboardStickyView(props: ViewProps) {
	return <View {...props} testID="above-keyboard" />;
}
