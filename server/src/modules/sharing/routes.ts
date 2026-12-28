import { eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';

import { type Item, ITEM_STATUSES } from '@/modules/collection/domain/item';
import {
	keepShared,
	type SharedCollection,
	type SharedItem,
} from '@/modules/sharing/domain/shared-collection';

import { type Database, violatedConstraint } from '../../database/database';
import type { Files } from '../../files/files';
import { HttpError } from '../../http/errors';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import { profiles } from '../account/schema';
import { readItems } from '../collection/items';
import { shareLinks } from './schema';

const atMost50 = <T extends z.ZodType>(value: T) => z.array(value).max(50);

const filtersSchema = z.object({
	brands: atMost50(z.string().max(100)),
	sizes: atMost50(z.number()),
	conditions: atMost50(z.int()),
	statuses: atMost50(z.enum(ITEM_STATUSES)),
});

const linkAddress = z.object({ token: z.string().max(100) });

/** Names each field, so that a new one stays private until someone adds it here. */
function toSharedItem(item: Item): SharedItem {
	const { id, condition, status, photos, estimatedValue, details } = item;
	return { id, condition, status, photos, estimatedValue, details };
}

export function sharingRoutes({
	database,
	files,
}: {
	database: Database;
	files: Files;
}): Route[] {
	return [
		{
			method: 'post',
			path: '/share-links',
			access: 'account',
			limit: { calls: 60, seconds: 3600 },
			handle: async (req, res, account) => {
				const filters = parse(filtersSchema, req.body);
				// The only protection of a link: nobody can guess it.
				const token = randomBytes(16).toString('base64url');
				try {
					await database
						.insert(shareLinks)
						.values({ token, ownerId: account.id, filters });
				} catch (error) {
					if (
						violatedConstraint(error) ===
						'share_links_owner_id_profiles_user_id_fk'
					) {
						throw new HttpError(
							'not_found',
							'Choose a username first.'
						);
					}
					throw error;
				}
				res.status(201).json({ token });
			},
		},
		{
			method: 'get',
			path: '/share-links/:token',
			access: 'public',
			limit: { calls: 60, seconds: 60 },
			handle: async (req, res) => {
				const { token } = parse(linkAddress, req.params);
				const [link] = await database
					.select({ filters: shareLinks.filters, owner: profiles })
					.from(shareLinks)
					.innerJoin(
						profiles,
						eq(profiles.userId, shareLinks.ownerId)
					)
					.where(eq(shareLinks.token, token));
				if (!link) throw new HttpError('not_found', 'No such link.');

				const { filters, owner } = link;
				const items = await readItems(database, files, {
					ownerId: owner.userId,
				});
				res.json({
					owner: {
						id: owner.userId,
						username: owner.username,
						pictureUrl:
							owner.picturePath && files.urlOf(owner.picturePath),
						instagram: owner.isInstagramVisible
							? owner.instagramUsername
							: null,
					},
					items: keepShared(items.map(toSharedItem), filters),
				} satisfies SharedCollection);
			},
		},
	];
}
