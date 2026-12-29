import {
	BaseToast,
	type ToastConfig,
	type ToastConfigParams,
} from 'react-native-toast-message';

import { type ColorName, useColors } from './theme/use-colors';

type WrappedToastProps = Pick<
	ToastConfigParams<unknown>,
	'text1' | 'text2' | 'onPress'
> & { tone: ColorName };

/** The toasts of the library cut the title and the description after one line. */
function WrappedToast({ tone, ...toast }: WrappedToastProps) {
	const colors = useColors();

	return (
		<BaseToast
			{...toast}
			style={{
				borderLeftColor: colors[tone],
				backgroundColor: colors.surface,
				height: 'auto',
				minHeight: 60,
				paddingVertical: 8,
			}}
			text1Style={{ color: colors.ink }}
			text2Style={{ color: colors['ink-muted'] }}
			text1NumberOfLines={2}
			text2NumberOfLines={3}
		/>
	);
}

const toned =
	(tone: ColorName) =>
	({ text1, text2, onPress }: ToastConfigParams<unknown>) => (
		<WrappedToast
			tone={tone}
			text1={text1}
			text2={text2}
			onPress={onPress}
		/>
	);

export const toastConfig: ToastConfig = {
	success: toned('success'),
	error: toned('primary'),
	info: toned('info-bright'),
};
