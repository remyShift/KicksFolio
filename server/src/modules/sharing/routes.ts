import { eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';

import { ITEM_STATUSES } from '@/modules/collection/domain/item';
import {
	keepShared,
	type SharedCollection,
} from '@/modules/sharing/domain/shared-collection';

import { type Database, violatedConstraint } from '../../database/database';
import type { Files } from '../../files/files';
import { languageFrom } from '../../http/language';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import { BusinessError } from '../../kernel/business-error';
import { toPublicProfile } from '../account/profile';
import { profiles } from '../account/schema';
import { readItems, toPublicItem } from '../collection/items';
import { shareLinks } from './schema';
import { missingSharePage, sharePage } from './share-page';

const atMost50 = <T extends z.ZodType>(value: T) => z.array(value).max(50);

const filtersSchema = z.object({
	brands: atMost50(z.string().max(100)),
	sizes: atMost50(z.number()),
	conditions: atMost50(z.int()),
	statuses: atMost50(z.enum(ITEM_STATUSES)),
});

const linkAddress = z.object({ token: z.string().max(100) });

type Dependencies = { database: Database; files: Files };

/** Null when no link has this token. */
async function openLink(
	{ database, files }: Dependencies,
	token: string
): Promise<SharedCollection | null> {
	const [link] = await database
		.select({ filters: shareLinks.filters, owner: profiles })
		.from(shareLinks)
		.innerJoin(profiles, eq(profiles.userId, shareLinks.ownerId))
		.where(eq(shareLinks.token, token));
	if (!link) return null;

	const { filters, owner } = link;
	const items = await readItems(database, files, { ownerId: owner.userId });
	return {
		owner: toPublicProfile(owner, files),
		items: keepShared(items.map(toPublicItem), filters),
	};
}

/** For a browser. Outside /v1, at the address that the app puts in a link. */
export function sharePageRoute(dependencies: Dependencies): Route {
	return {
		method: 'get',
		path: '/shared.html',
		access: 'public',
		limit: { calls: 60, seconds: 60 },
		handle: async (req, res) => {
			const language = languageFrom(req.get('accept-language'));
			const address = linkAddress.safeParse(req.query);
			const collection =
				address.success &&
				(await openLink(dependencies, address.data.token));

			res.set({
				'content-security-policy':
					"default-src 'none'; img-src *; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
				// The token is in the address: nobody else must read it there.
				'referrer-policy': 'no-referrer',
				'x-robots-tag': 'noindex',
				'cache-control': 'no-store',
				vary: 'accept-language',
			}).type('html');
			if (!collection) {
				res.status(404).send(missingSharePage(language));
				return;
			}
			const { token } = address.data;
			res.send(sharePage(collection, { token, language }));
		},
	};
}

export function sharingRoutes(dependencies: Dependencies): Route[] {
	const { database } = dependencies;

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
						throw new BusinessError(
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
				const collection = await openLink(dependencies, token);
				if (!collection) {
					throw new BusinessError('not_found', 'No such link.');
				}
				res.json(collection);
			},
		},
	];
}
