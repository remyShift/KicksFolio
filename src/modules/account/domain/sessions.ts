/** `unreachable` when someone is signed in and the backend cannot confirm it. */
export type Session = { accountId: string } | 'nobody' | 'unreachable';

export type Sessions = {
	/** Calls back now, then each time it changes. Returns how to stop. */
	follow: (onChange: (session: Session) => void) => () => void;
	signOut: () => Promise<void>;
};
