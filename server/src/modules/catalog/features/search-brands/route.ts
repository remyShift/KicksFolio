import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import { type Brands, searchBrands } from '../../domain/brands';

const searchSchema = z.object({ search: z.string().max(50) });

export const searchBrandsRoute = (brands: Brands): Route => ({
	method: 'get',
	path: '/brands',
	access: 'account',
	handle: async (req, res) => {
		const { search } = parse(searchSchema, req.query);
		res.json(searchBrands(await brands.list(), search));
	},
});
