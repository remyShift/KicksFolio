import { type Server, ServerError } from '@/platform/server';
import type { SessionCookie } from '@/platform/session-cookie';

import type { Session, Sessions } from '../domain/sessions';

/** `server` reads and saves its session in `cookie`. */
export function createHttpSessions(
	server: Server,
	cookie: SessionCookie
): Sessions {
	const ask = async (): Promise<Session> => {
		if (!cookie.read()) return 'nobody';
		try {
			const { id } = await server.call<{ id: string }>('GET', '/v1/me');
			return { accountId: id };
		} catch (error) {
			const isOver =
				error instanceof ServerError &&
				error.code === 'unauthenticated';
			return isOver ? 'nobody' : 'unreachable';
		}
	};

	return {
		follow: (onChange) => {
			let last = 0;
			const tell = async () => {
				last += 1;
				const turn = last;
				const session = await ask();
				// The cookie may have changed since, or nobody follows anymore.
				if (turn === last) onChange(session);
			};
			void tell();
			const stop = cookie.follow(() => void tell());
			return () => {
				last += 1;
				stop();
			};
		},

		signOut: async () => {
			await server.call('POST', '/api/auth/sign-out', {});
			cookie.save(null);
		},
	};
}
