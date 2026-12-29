import { UnreachableError } from './unreachable';

type Settings = {
	url: string;
	/** The cookie of the current session, or null when nobody is signed in. */
	readCookie: () => string | null;
	/** Called with the cookie of a session that opens, or null once it is over. */
	saveCookie?: (cookie: string | null) => void;
	/** The language chosen in the app, for the emails. */
	readLanguage?: () => string;
};

/** Better Auth only answers the app when it knows the app is asking. */
const APP_ORIGIN = 'kicksfolio://';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type Server = {
	url: string;
	/** Resolves to undefined when the answer has no content. */
	call: <Answer = void>(
		method: Method,
		path: string,
		/** The bytes of a file, or anything else to send as JSON. */
		body?: unknown
	) => Promise<Answer>;
	/** Enters the session that these cookies hold. False when they hold none. */
	openSession: (cookies: string) => boolean;
	/** The same server, with a session of its own until `keep` makes it the current one. */
	apart: () => { server: Server; keep: () => void };
};

/** The error codes are those of the server, see `server/src/http/errors.ts`. */
export class ServerError extends Error {
	constructor(
		readonly code: string,
		message: string
	) {
		super(message);
		this.name = 'ServerError';
	}
}

/**
 * The cookie of the session in what the server sends, or null. Its name starts
 * with `__Secure-` over https.
 */
export const readSessionCookie = (cookies: string | null) =>
	/(?:__Secure-)?better-auth\.session_token=[^;,\s]+/.exec(
		cookies ?? ''
	)?.[0] ?? null;

const NO_CONTENT = 204;

/** How the server says that it closed the session. */
const CLOSED_SESSION = /better-auth\.session_token=(?:[;,]|$)/;

/** Calls our own server, in the name of the current session. */
export function createServer({
	url,
	readCookie,
	saveCookie,
	readLanguage,
}: Settings): Server {
	const openSession = (cookies: string | null) => {
		const cookie = readSessionCookie(cookies);
		if (cookie) saveCookie?.(cookie);
		return cookie !== null;
	};

	/** An answer may open a session, or close the current one. */
	const followSession = (cookies: string | null) => {
		const isOpened = openSession(cookies);
		if (!isOpened && CLOSED_SESSION.test(cookies ?? '')) {
			saveCookie?.(null);
		}
	};

	const send = (method: Method, path: string, body: unknown) => {
		const cookie = readCookie();
		const language = readLanguage?.();
		return fetch(`${url}${path}`, {
			method,
			headers: {
				'expo-origin': APP_ORIGIN,
				...(cookie && { cookie }),
				...(language && { 'accept-language': language }),
				...(body !== undefined && {
					'content-type':
						body instanceof ArrayBuffer
							? 'application/octet-stream'
							: 'application/json',
				}),
			},
			body: body instanceof ArrayBuffer ? body : JSON.stringify(body),
			// The cookie above is the only one: the phone must not add its own.
			credentials: 'omit',
		}).catch(() => {
			throw new UnreachableError();
		});
	};

	return {
		url,
		openSession,

		apart() {
			let cookie: string | null = null;
			const server = createServer({
				url,
				readLanguage,
				readCookie: () => cookie,
				saveCookie: (opened) => {
					cookie = opened;
				},
			});
			return { server, keep: () => void openSession(cookie) };
		},

		async call<Answer>(
			method: Method,
			path: string,
			body?: unknown
		): Promise<Answer> {
			const cookie = readCookie();
			const response = await send(method, path, body);
			if (!response.ok) {
				const error = await readError(response);
				const isOver = error.code === 'unauthenticated';
				// Unless another session opened since.
				if (isOver && cookie && cookie === readCookie()) {
					saveCookie?.(null);
				}
				throw error;
			}
			followSession(response.headers.get('set-cookie'));
			return response.status === NO_CONTENT
				? (undefined as Answer)
				: response.json();
		},
	};
}

async function readError(response: Response) {
	try {
		const answer = await response.json();
		// Our routes put it in `error`, those of Better Auth do not.
		const { code, message } = answer.error ?? answer;
		if (!code) throw new Error('No code');
		return new ServerError(code, message);
	} catch {
		// Not from our code: the host is down, or a proxy answered.
		return new ServerError('unknown', `Status ${response.status}`);
	}
}
