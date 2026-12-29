/** Why the business refuses. How the API says it is up to http/. */
export type Refusal =
	| 'invalid'
	| 'not_found'
	| 'username_taken'
	| 'limit_reached'
	| 'search_unavailable'
	| 'searches_used_up'
	| 'reports_unavailable';

/** An error the caller may read: its message is sent as is. */
export class BusinessError extends Error {
	constructor(
		readonly reason: Refusal,
		message: string
	) {
		super(message);
	}
}
