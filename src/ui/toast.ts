import Toast from 'react-native-toast-message';

const show = (type: string) => (title: string, description: string) =>
	Toast.show({ type, text1: title, text2: description });

/** Says something at the top of the screen for a few seconds. */
export const toast = {
	info: show('info'),
	success: show('success'),
	error: show('error'),
	/** Takes back what it says, once the screen says more. */
	hide: () => Toast.hide(),
};
