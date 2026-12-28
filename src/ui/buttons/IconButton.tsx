import type { ReactNode } from 'react';

import { Pressable } from 'react-native';

type IconButtonProps = {
	/** What it does, for those who cannot see the icon. */
	label: string;
	children: ReactNode;
	onPress: () => void;
	hasBorder?: boolean;
	isTransparent?: boolean;
	testID?: string;
};

export function IconButton({
	label,
	children,
	onPress,
	hasBorder = false,
	isTransparent = false,
	testID,
}: IconButtonProps) {
	return (
		<Pressable
			className={`p-3 rounded-md flex items-center justify-center ${
				isTransparent ? 'bg-transparent' : 'bg-white'
			} ${hasBorder ? 'border border-gray-200' : ''}`}
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={label}
			testID={testID}
		>
			{children}
		</Pressable>
	);
}
