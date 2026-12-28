import type { Route } from './http/route';

/** Every route of the API. The access tests go through this list. */
export const routes: Route[] = [
	{
		method: 'get',
		path: '/health',
		access: 'public',
		// Does not touch the database: anyone could call it to use up its free hours.
		handle: (_req, res) => {
			res.json({ status: 'ok' });
		},
	},
];
