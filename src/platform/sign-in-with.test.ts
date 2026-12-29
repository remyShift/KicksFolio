import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';

import { askAppleToken, openSignInPage } from './sign-in-with';

jest.mock('expo-apple-authentication', () => ({
	AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
	signInAsync: jest.fn(),
}));
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));

const signInAsync = jest.mocked(AppleAuthentication.signInAsync);
const openAuthSession = jest.mocked(WebBrowser.openAuthSessionAsync);

type Credential = AppleAuthentication.AppleAuthenticationCredential;

describe('askAppleToken', () => {
	it('gives the token of Apple', async () => {
		signInAsync.mockResolvedValue({ identityToken: 'token' } as Credential);

		expect(await askAppleToken()).toBe('token');
	});

	it('gives nothing when the person changes their mind', async () => {
		signInAsync.mockRejectedValue({ code: 'ERR_REQUEST_CANCELED' });

		expect(await askAppleToken()).toBeNull();
	});

	it('fails when Apple fails', async () => {
		const failure = { code: 'ERR_REQUEST_FAILED' };
		signInAsync.mockRejectedValue(failure);

		await expect(askAppleToken()).rejects.toBe(failure);
	});

	it('fails when Apple gives no token', async () => {
		signInAsync.mockResolvedValue({ identityToken: null } as Credential);

		await expect(askAppleToken()).rejects.toThrow('no token');
	});
});

describe('openSignInPage', () => {
	// The types are an enum of the module, which is replaced here.
	const answer = (result: { type: string; url?: string }) =>
		openAuthSession.mockResolvedValue(
			result as WebBrowser.WebBrowserAuthSessionResult
		);
	const open = () => openSignInPage('https://sign.in', 'kicksfolio://auth');

	it('gives the address that the page ended on', async () => {
		const url = 'kicksfolio://auth?cookie=1';
		answer({ type: 'success', url });

		expect(await open()).toBe(url);
	});

	it.each(['cancel', 'dismiss'] as const)(
		'gives nothing when the person closes it (%s)',
		async (type) => {
			answer({ type });

			expect(await open()).toBeNull();
		}
	);

	it('fails when the page does not open', async () => {
		answer({ type: 'locked' });

		await expect(open()).rejects.toThrow('locked');
	});
});
