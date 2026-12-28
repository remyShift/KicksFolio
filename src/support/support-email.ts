import { Linking } from 'react-native';

export const SUPPORT_EMAIL = 'contact@kicksfolio.com';

/** Opens the mail app on a draft. Fails on a device that has none. */
export async function writeToSupport(subject: string, body: string) {
	await Linking.openURL(
		`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
	);
}
