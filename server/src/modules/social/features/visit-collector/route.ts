import { z } from 'zod';

import type { VisitedItem } from '@/modules/social/domain/collector';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import { BusinessError } from '../../../../kernel/business-error';
import { type Items, toPublicItem } from '../../../collection';
import type { Collectors } from '../../domain/collectors';

const addressSchema = z.object({ collectorId: z.uuid() });

export const visitCollectorRoutes = ({
	collectors,
	items,
}: {
	collectors: Collectors;
	items: Items;
}): Route[] => [
	{
		method: 'get',
		path: '/collectors/:collectorId',
		access: 'account',
		handle: async (req, res, account) => {
			const { collectorId } = parse(addressSchema, req.params);
			const collector = await collectors.find(account.id, collectorId);
			if (!collector) {
				throw new BusinessError('not_found', 'No such collector.');
			}
			res.json(collector);
		},
	},
	{
		method: 'get',
		path: '/collectors/:collectorId/items',
		access: 'account',
		handle: async (req, res) => {
			const { collectorId } = parse(addressSchema, req.params);
			const owned = await items.list(collectorId);
			res.json(
				owned.map((item): VisitedItem => ({
					...toPublicItem(item),
					addedAt: item.addedAt,
				}))
			);
		},
	},
];
