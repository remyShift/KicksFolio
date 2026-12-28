import type { ErrorRequestHandler, RequestHandler } from 'express';

const STATUS_BY_CODE = {
	invalid_request: 400,
	unauthenticated: 401,
	not_found: 404,
	username_taken: 409,
	payload_too_large: 413,
	too_many_requests: 429,
	internal: 500,
	search_unavailable: 503,
	reports_unavailable: 503,
} as const;

export type ErrorCode = keyof typeof STATUS_BY_CODE;

/** An error the caller may read: its message is sent as is. */
export class HttpError extends Error {
	readonly status: number;

	constructor(
		readonly code: ErrorCode,
		message: string
	) {
		super(message);
		this.status = STATUS_BY_CODE[code];
	}
}

/** What Express refuses before a route runs. Its messages quote the request. */
function fromExpress(error: unknown): HttpError | null {
	const malformed = new HttpError(
		'invalid_request',
		'The request is malformed.'
	);
	// An address it cannot decode, such as /items/%zz.
	if (error instanceof URIError) return malformed;
	// Only the errors of express.json() have a `type`.
	if (!(error instanceof Error) || !('type' in error)) return null;
	return error.type === 'entity.too.large'
		? new HttpError('payload_too_large', 'The body is too large.')
		: malformed;
}

export const routeNotFound: RequestHandler = () => {
	throw new HttpError('not_found', 'There is nothing at this address.');
};

export const sendError: ErrorRequestHandler = (error, _req, res, next) => {
	if (res.headersSent) {
		next(error);
		return;
	}

	let known = error instanceof HttpError ? error : fromExpress(error);
	if (!known) {
		console.error(error);
		known = new HttpError('internal', 'Something went wrong on our side.');
	}

	res.status(known.status).json({
		error: { code: known.code, message: known.message },
	});
};
