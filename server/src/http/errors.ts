import type { ErrorRequestHandler, RequestHandler } from 'express';

import { BusinessError, type Refusal } from '../kernel/business-error';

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

type ErrorCode = keyof typeof STATUS_BY_CODE;

const CODE_BY_REFUSAL: Record<Refusal, ErrorCode> = {
	invalid: 'invalid_request',
	not_found: 'not_found',
	username_taken: 'username_taken',
	limit_reached: 'too_many_requests',
	search_unavailable: 'search_unavailable',
	// The same for who searches: only the owner of the server can do something.
	searches_used_up: 'search_unavailable',
	reports_unavailable: 'reports_unavailable',
};

/** What is wrong with the request itself. The business throws a `BusinessError` instead. */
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

export const routeNotFound: RequestHandler = () => {
	throw new HttpError('not_found', 'There is nothing at this address.');
};

// biome-ignore lint/complexity/useMaxParams: Express knows an error handler by its four parameters.
export const sendError: ErrorRequestHandler = (error, _req, res, next) => {
	if (res.headersSent) {
		next(error);
		return;
	}

	let known = toHttpError(error);
	if (!known) {
		console.error(error);
		known = new HttpError('internal', 'Something went wrong on our side.');
	}

	res.status(known.status).json({
		error: { code: known.code, message: known.message },
	});
};

function toHttpError(error: unknown): HttpError | null {
	if (error instanceof HttpError) return error;
	return error instanceof BusinessError
		? new HttpError(CODE_BY_REFUSAL[error.reason], error.message)
		: fromExpress(error);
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
