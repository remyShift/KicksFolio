import type { ErrorRequestHandler, RequestHandler } from 'express';

const STATUS_BY_CODE = {
	invalid_request: 400,
	unauthenticated: 401,
	not_found: 404,
	payload_too_large: 413,
	internal: 500,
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

/** What express.json() throws has a status, and a message that quotes the body. */
function fromBodyParser(error: unknown): HttpError | null {
	if (!(error instanceof Error) || !('status' in error)) return null;
	if (error.status === 413) {
		return new HttpError('payload_too_large', 'The body is too large.');
	}
	if (typeof error.status === 'number' && error.status < 500) {
		return new HttpError('invalid_request', 'The request is malformed.');
	}
	return null;
}

export const routeNotFound: RequestHandler = () => {
	throw new HttpError('not_found', 'There is nothing at this address.');
};

export const sendError: ErrorRequestHandler = (error, _req, res, next) => {
	if (res.headersSent) {
		next(error);
		return;
	}

	let known = error instanceof HttpError ? error : fromBodyParser(error);
	if (!known) {
		console.error(error);
		known = new HttpError('internal', 'Something went wrong on our side.');
	}

	res.status(known.status).json({
		error: { code: known.code, message: known.message },
	});
};
