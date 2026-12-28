import { type Request, type Response, Router } from 'express';

import { HttpError } from './errors';

export type Account = { id: string };

/** Who sent this request, or null without a valid session. */
export type ReadAccount = (req: Request) => Promise<Account | null>;

type Address = {
	method: 'get' | 'post' | 'put' | 'patch' | 'delete';
	/** Starts after /v1. */
	path: string;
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

export function createRouter(routes: Route[], readAccount: ReadAccount) {
	const router = Router();

	for (const route of routes) {
		router[route.method](route.path, async (req, res) => {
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
