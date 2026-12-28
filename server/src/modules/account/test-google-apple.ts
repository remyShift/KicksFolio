import { createSign, generateKeyPairSync } from 'node:crypto';
import { vi } from 'vitest';

export const GOOGLE_KEYS = {
	clientId: 'google-id',
	clientSecret: 'google-secret',
};

const { publicKey, privateKey } = generateKeyPairSync('rsa', {
	modulusLength: 2048,
});

/** A token as Google and Apple sign them. */
function signToken(claims: object) {
	const encode = (part: object) =>
		Buffer.from(JSON.stringify(part)).toString('base64url');
	const now = Math.floor(Date.now() / 1000);
	const content = [
		encode({ alg: 'RS256', kid: 'test' }),
		encode({
			sub: 'ada-there',
			email: 'ada@example.com',
			email_verified: true,
			iat: now,
			exp: now + 600,
			...claims,
		}),
	].join('.');
	const signature = createSign('RSA-SHA256')
		.update(content)
		.sign(privateKey, 'base64url');
	return `${content}.${signature}`;
}

export const appleToken = (claims: object = {}) =>
	signToken({
		iss: 'https://appleid.apple.com',
		aud: 'app.kicksfolio',
		...claims,
	});

export const googleToken = (claims: object = {}) =>
	signToken({
		iss: 'https://accounts.google.com',
		aud: GOOGLE_KEYS.clientId,
		...claims,
	});

/** Stands for their servers, until `vi.restoreAllMocks()`. Google gives this token. */
export function answerForGoogleAndApple(googleAnswer = () => googleToken()) {
	const realFetch = globalThis.fetch;
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
		const url = String(input instanceof Request ? input.url : input);
		if (url === 'https://appleid.apple.com/auth/keys') {
			const key = publicKey.export({ format: 'jwk' });
			return Response.json({
				keys: [{ ...key, kid: 'test', alg: 'RS256' }],
			});
		}
		if (url === 'https://oauth2.googleapis.com/token') {
			return Response.json({
				access_token: 'access',
				id_token: googleAnswer(),
				token_type: 'Bearer',
				expires_in: 600,
			});
		}
		return realFetch(input, init);
	});
}
