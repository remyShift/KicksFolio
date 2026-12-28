type Storage = {
	getItem: (key: string) => string | null;
	setItem: (key: string, value: string) => void;
	deleteItemAsync: (key: string) => Promise<void>;
};

export type SessionCookie = ReturnType<typeof createSessionCookie>;

const KEY = 'session-cookie';

/** The cookie of the current session, kept in `storage` between two launches. */
export function createSessionCookie(storage: Storage) {
	let current: string | null | undefined;
	const followers = new Set<() => void>();

	return {
		read(): string | null {
			if (current === undefined) current = storage.getItem(KEY);
			return current;
		},

		save(cookie: string | null) {
			current = cookie;
			if (cookie) storage.setItem(KEY, cookie);
			else void storage.deleteItemAsync(KEY);
			followers.forEach((follower) => follower());
		},

		/** Calls back each time it is saved. Returns how to stop. */
		follow(onChange: () => void) {
			followers.add(onChange);
			return () => void followers.delete(onChange);
		},
	};
}
