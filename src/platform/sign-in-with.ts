import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';

const { FULL_NAME, EMAIL } = AppleAuthentication.AppleAuthenticationScope;

/** Null when the person changes their mind. */
export async function askAppleToken(): Promise<string | null> {
	try {
		const { identityToken } = await AppleAuthentication.signInAsync({
			requestedScopes: [FULL_NAME, EMAIL],
		});
		if (!identityToken) throw new Error('Apple gave no token');
		return identityToken;
	} catch (error) {
		const { code } = error as { code?: string };
		if (code === 'ERR_REQUEST_CANCELED') return null;
		throw error;
	}
}

/** The address the page ended on, or null when the person closes it. */
export async function openSignInPage(
	url: string,
	returnUrl: string
): Promise<string | null> {
	const result = await WebBrowser.openAuthSessionAsync(url, returnUrl);
	if (result.type === 'success') return result.url;
	if (result.type === 'cancel' || result.type === 'dismiss') return null;
	throw new Error(`The sign in page did not open: ${result.type}`);
}
