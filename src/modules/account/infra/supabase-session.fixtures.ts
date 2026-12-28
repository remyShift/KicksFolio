const encode = (value: object) =>
	Buffer.from(JSON.stringify(value)).toString('base64url');

/** Valid until 2096. */
export const ACCESS_TOKEN = [
	encode({ alg: 'HS256', typ: 'JWT' }),
	encode({ sub: 'ada', exp: 4_000_000_000 }),
	'c2lnbmF0dXJl',
].join('.');

export const USER = { id: 'ada', email: 'ada@example.com' };

export const SESSION = {
	access_token: ACCESS_TOKEN,
	refresh_token: 'refresh',
	expires_in: 3600,
	token_type: 'bearer',
	user: USER,
};
