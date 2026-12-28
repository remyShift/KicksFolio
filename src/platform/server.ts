type Settings = {
	url: string;
	/** The cookie of the current session, or null when nobody is signed in. */
	readCookie: () => string | null;
};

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

async function readError(response: Response) {
	try {
		const { error } = await response.json();
		return new ServerError(error.code, error.message);
	} catch {
		// Not from our code: the host is down, or a proxy answered.
		return new ServerError('unknown', `Status ${response.status}`);
	}
}

/** Calls our own server, in the name of the current session. */
export function createServer({ url, readCookie }: Settings) {
	return {
		/** Resolves to undefined when the answer has no content. */
		async call<Answer = void>(
			method: 'GET' | 'PUT' | 'DELETE',
			path: string
		): Promise<Answer> {
			const cookie = readCookie();
			const response = await fetch(`${url}${path}`, {
				method,
				headers: cookie ? { cookie } : {},
				// The cookie above is the only one: the phone must not add its own.
				credentials: 'omit',
			});
			if (!response.ok) throw await readError(response);
			return response.status === 204
				? (undefined as Answer)
				: response.json();
		},
	};
}
