import { View, type ViewProps } from 'react-native';

/** The real one needs the native side. What it holds goes up with the keyboard. */
export function KeyboardStickyView({
	enabled = true,
	...props
}: ViewProps & { enabled?: boolean }) {
	return (
		<View
			{...props}
			testID={enabled ? 'above-keyboard' : 'under-keyboard'}
		/>
	);
}
