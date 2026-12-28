import {
	BaseToast,
	type ToastConfig,
	type ToastConfigParams,
} from 'react-native-toast-message';

/** The toasts of the library cut the title and the description after one line. */
const wrappedToast =
	(borderLeftColor: string) =>
	({ text1, text2, onPress }: ToastConfigParams<unknown>) => (
		<BaseToast
			text1={text1}
			text2={text2}
			onPress={onPress}
			style={{
				borderLeftColor,
				height: 'auto',
				minHeight: 60,
				paddingVertical: 8,
			}}
			text1NumberOfLines={2}
			text2NumberOfLines={3}
		/>
	);

export const toastConfig: ToastConfig = {
	success: wrappedToast('#69C779'),
	error: wrappedToast('#FE6301'),
	info: wrappedToast('#87CEFA'),
};
