type Settings = {
	url: string;
	/** The cookie of the current session, or null when nobody is signed in. */
	readCookie: () => string | null;
	/** Called with the cookie of each session that the server opens. */
	saveCookie?: (cookie: string) => void;
	/** The language chosen in the app, for the emails. */
	readLanguage?: () => string;
};

/** Better Auth only answers the app when it knows the app is asking. */
const APP_ORIGIN = 'kicksfolio://';

export type Server = ReturnType<typeof createServer>;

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

/** Calls our own server, in the name of the current session. */
export function createServer({
	url,
	readCookie,
	saveCookie,
	readLanguage,
}: Settings) {
	return {
		/** Resolves to undefined when the answer has no content. */
		async call<Answer = void>(
			method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
			path: string,
			/** The bytes of a file, or anything else to send as JSON. */
			body?: unknown
		): Promise<Answer> {
			const cookie = readCookie();
			const language = readLanguage?.();
			const response = await fetch(`${url}${path}`, {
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
			});
			if (!response.ok) throw await readError(response);
			const opened = readSessionCookie(
				response.headers.get('set-cookie')
			);
			if (opened) saveCookie?.(opened);
			return response.status === 204
				? (undefined as Answer)
				: response.json();
		},
	};
}
