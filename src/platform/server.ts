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
	/** Gives the answer as it is, even a refusal, for what does not answer like our routes. */
	send: (
		method: Method,
		path: string,
		content?: { body?: unknown; headers?: Record<string, string> }
	) => Promise<Response>;
	/** Enters the session of this cookie, or leaves the current one. */
	changeSession: (cookie: string | null) => void;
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

const NO_CONTENT = 204;

type WrittenError = { code?: string; message?: string };
type RefusedAnswer = WrittenError & { error?: WrittenError };

/** Calls our own server, in the name of the current session. */
export function createServer({
	url,
	readCookie,
	saveCookie,
	readLanguage,
}: Settings): Server {
	const changeSession = (cookie: string | null) => saveCookie?.(cookie);

	const send: Server['send'] = (method, path, { body, headers } = {}) => {
		const cookie = readCookie();
		const language = readLanguage?.();
		return fetch(`${url}${path}`, {
			method,
			headers: {
				...headers,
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
		send,
		changeSession,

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
			return {
				server,
				keep: () => {
					if (cookie) changeSession(cookie);
				},
			};
		},

		async call<Answer>(
			method: Method,
			path: string,
			body?: unknown
		): Promise<Answer> {
			const cookie = readCookie();
			const response = await send(method, path, { body });
			if (!response.ok) {
				const error = await readError(response, ({ error }) => error);
				const isOver = error.code === 'unauthenticated';
				// Unless another session opened since.
				if (isOver && cookie && cookie === readCookie()) {
					changeSession(null);
				}
				throw error;
			}
			return response.status === NO_CONTENT
				? (undefined as Answer)
				: response.json();
		},
	};
}

/** The error of an answer. `find` says where its code is. */
export async function readError(
	response: Response,
	find: (answer: RefusedAnswer) => WrittenError | undefined
) {
	try {
		const error = find(await response.json());
		if (!error?.code) throw new Error('No code');
		return new ServerError(error.code, error.message ?? '');
	} catch {
		// Not from our code: the host is down, or a proxy answered.
		return new ServerError('unknown', `Status ${response.status}`);
	}
}
