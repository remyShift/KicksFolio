/** The phone is offline, or nothing answers at the other end. */
export class UnreachableError extends Error {
	constructor() {
		super('The server did not answer');
		this.name = 'UnreachableError';
	}
}

/** The translation key that blames the connection when it is at fault, or `fallback`. */
export const failureMessage = (error: unknown, fallback: string) =>
	error instanceof UnreachableError ? 'ui.unreachable' : fallback;
