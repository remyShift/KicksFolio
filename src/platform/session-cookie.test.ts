import { createSessionCookie } from './session-cookie';

const refuse = () => {
	throw new Error('Locked');
};

describe('the session cookie', () => {
	it('lasts until the next launch', () => {
		const kept = new Map<string, string>();
		const storage = {
			getItem: (key: string) => kept.get(key) ?? null,
			setItem: (key: string, value: string) => void kept.set(key, value),
			deleteItemAsync: async (key: string) => void kept.delete(key),
		};

		createSessionCookie(storage).save('session=ada');
		expect(createSessionCookie(storage).read()).toBe('session=ada');

		createSessionCookie(storage).save(null);
		expect(createSessionCookie(storage).read()).toBeNull();
	});

	it('lasts until the app closes on a phone that cannot keep it', () => {
		const cookie = createSessionCookie({
			getItem: refuse,
			setItem: refuse,
			deleteItemAsync: async () => refuse(),
		});
		expect(cookie.read()).toBeNull();

		cookie.save('session=ada');
		expect(cookie.read()).toBe('session=ada');

		cookie.save(null);
		expect(cookie.read()).toBeNull();
	});
});
