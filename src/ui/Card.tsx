import type { ReactNode } from 'react';

import { Pressable, type PressableProps, View } from 'react-native';

import { useColors } from './theme/use-colors';

type CardProps = Pick<PressableProps, 'hitSlop' | 'testID'> & {
	children: ReactNode;
	onPress: () => void;
	/** For its size and what is inside, not for its look. */
	className?: string;
};

/** What stands out of the background and can be pressed, with its orange shadow. */
export function Card({ children, className = '', ...props }: CardProps) {
	const colors = useColors();

	return (
		<View className="relative">
			<View
				className="absolute bg-primary"
				style={{
					top: 6,
					left: 4,
					right: -4,
					bottom: -6,
					borderRadius: 6,
					zIndex: -1,
				}}
			/>
			<Pressable
				{...props}
				className={`bg-surface rounded-md ${className}`.trim()}
				android_ripple={{ color: colors['surface-muted'] }}
			>
				{children}
			</Pressable>
		</View>
	);
}
