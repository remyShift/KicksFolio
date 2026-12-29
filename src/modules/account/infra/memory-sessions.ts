import type { Session, Sessions } from '../domain/sessions';

/** For tests. `change` stands for what happens in the backend. */
export function createMemorySessions(first: Session = 'nobody') {
	let session = first;
	const followers = new Set<(session: Session) => void>();

	const change = (next: Session) => {
		session = next;
		for (const follower of followers) follower(next);
	};
	const adapter: Sessions = {
		follow: (onChange) => {
			followers.add(onChange);
			onChange(session);
			return () => followers.delete(onChange);
		},
		signOut: async () => change('nobody'),
	};

	return Object.assign(adapter, { change });
}
