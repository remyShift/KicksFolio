import { type Request, type Response, Router } from 'express';

import type { Limit } from '../kernel/limit';
import { HttpError } from './errors';
import type { CountCall } from './rate-limit';

export type Account = { id: string };

/** Who sent this request, or null without a valid session. */
export type ReadAccount = (req: Request) => Promise<Account | null>;

type Address = {
	method: 'get' | 'post' | 'put' | 'patch' | 'delete';
	/** Starts after /v1, except for a page. */
	path: string;
	/** How often one address may call it. */
	limit?: Limit;
	/** How often everyone together may call it. */
	totalLimit?: Limit;
};

/**
 * A route says who may call it, or it does not compile. An `account` route gets
 * the account of the session: it never reads one from the request.
 */
export type Route = Address &
	(
		| {
				access: 'public';
				handle: (req: Request, res: Response) => Promise<void> | void;
		  }
		| {
				access: 'account';
				handle: (
					req: Request,
					res: Response,
					account: Account
				) => Promise<void> | void;
		  }
	);

type Dependencies = { readAccount: ReadAccount; countCall: CountCall };

export function createRouter(
	routes: Route[],
	{ readAccount, countCall }: Dependencies
) {
	const router = Router();

	for (const route of routes) {
		router[route.method](route.path, async (req, res) => {
			// The total comes last: a refused call does not use it up.
			const isAllowed =
				(!route.limit ||
					(await countCall(req, route.limit, 'address'))) &&
				(!route.totalLimit ||
					(await countCall(req, route.totalLimit, 'everyone')));
			if (!isAllowed) {
				throw new HttpError(
					'too_many_requests',
					'Too many calls. Try again later.'
				);
			}

			if (route.access === 'public') {
				await route.handle(req, res);
				return;
			}

			const account = await readAccount(req);
			if (!account) {
				throw new HttpError('unauthenticated', 'Sign in first.');
			}
			await route.handle(req, res, account);
		});
	}

	return router;
}
