import { z } from 'zod';

import { ITEM_STATUSES } from '@/modules/collection/domain/item';
import {
	DEFAULT_LIFETIME,
	LINK_LIFETIMES,
} from '@/modules/sharing/domain/link-lifetime';
import { SHARED_KINDS } from '@/modules/sharing/domain/shared-collection';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { ShareLinks } from '../../domain/share-links';
import { createLink } from './create-link';

const atMost50 = <T extends z.ZodType>(value: T) => z.array(value).max(50);

const linkSchema = z.object({
	kinds: z.array(z.enum(SHARED_KINDS)).min(1).optional(),
	brands: atMost50(z.string().max(100)),
	sizes: atMost50(z.number()),
	conditions: atMost50(z.int()),
	statuses: atMost50(z.enum(ITEM_STATUSES)),
	lifetime: z.enum(LINK_LIFETIMES).default(DEFAULT_LIFETIME),
});

export function createLinkRoute(links: ShareLinks): Route {
	const create = createLink(links);

	return {
		method: 'post',
		path: '/share-links',
		access: 'account',
		limit: { calls: 60, seconds: 3600 },
		handle: async (req, res, account) => {
			const { lifetime, ...filters } = parse(linkSchema, req.body);
			res.status(201).json({
				token: await create(account.id, filters, lifetime),
			});
		},
	};
}
