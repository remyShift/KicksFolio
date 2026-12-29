import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { Collectors } from '../../domain/collectors';

const searchSchema = z.object({
	search: z.string().trim().min(2).max(50),
	page: z.coerce.number().int().min(0).max(1000).default(0),
});

export const searchCollectorsRoute = (collectors: Collectors): Route => ({
	method: 'get',
	path: '/collectors',
	access: 'account',
	limit: { calls: 120, seconds: 60 },
	handle: async (req, res, account) => {
		const { search, page } = parse(searchSchema, req.query);
		res.json(await collectors.search(account.id, { text: search, page }));
	},
});
