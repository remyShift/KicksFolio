type Storage = {
	getItem: (key: string) => string | null;
	setItem: (key: string, value: string) => void;
	deleteItemAsync: (key: string) => Promise<void>;
};

export type SessionCookie = ReturnType<typeof createSessionCookie>;

const KEY = 'session-cookie';

/**
 * The cookie of the current session, kept in `storage` between two launches. A
 * phone that cannot keep it asks to sign in again at the next one.
 */
export function createSessionCookie(storage: Storage) {
	let current: string | null | undefined;
	const followers = new Set<() => void>();

	const keep = async (cookie: string | null) => {
		if (cookie) storage.setItem(KEY, cookie);
		else await storage.deleteItemAsync(KEY);
	};

	return {
		read(): string | null {
			if (current === undefined) {
				try {
					current = storage.getItem(KEY);
				} catch {
					current = null;
				}
			}
			return current;
		},

		save(cookie: string | null) {
			current = cookie;
			void keep(cookie).catch(() => {});
			for (const follower of followers) follower();
		},

		/** Calls back each time it is saved. Returns how to stop. */
		follow(onChange: () => void) {
			followers.add(onChange);
			return () => void followers.delete(onChange);
		},
	};
}
