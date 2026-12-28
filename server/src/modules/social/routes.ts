import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import type { VisitedItem } from '@/modules/social/domain/collector';

import { type Database, violatedConstraint } from '../../database/database';
import type { Files } from '../../files/files';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import { BusinessError } from '../../kernel/business-error';
import { readItems, toPublicItem } from '../collection/items';
import type { Notifier } from '../notifications/notifier';
import { findCollector, readFollowed, searchCollectors } from './collectors';
import { follows } from './schema';

const address = z.object({ collectorId: z.uuid() });

const searchSchema = z.object({
	search: z.string().trim().min(2).max(50),
	page: z.coerce.number().int().min(0).max(1000).default(0),
});

const noSuchCollector = () =>
	new BusinessError('not_found', 'No such collector.');

export function socialRoutes(dependencies: {
	database: Database;
	files: Files;
	notifier: Notifier;
}): Route[] {
	const { database, files, notifier } = dependencies;

	return [
		{
			// By part of a username.
			method: 'get',
			path: '/collectors',
			access: 'account',
			limit: { calls: 120, seconds: 60 },
			handle: async (req, res, account) => {
				const { search, page } = parse(searchSchema, req.query);
				res.json(
					await searchCollectors(dependencies, account.id, {
						text: search,
						page,
					})
				);
			},
		},
		{
			method: 'get',
			path: '/collectors/:collectorId',
			access: 'account',
			handle: async (req, res, account) => {
				const { collectorId } = parse(address, req.params);
				const collector = await findCollector(
					dependencies,
					account.id,
					collectorId
				);
				if (!collector) throw noSuchCollector();
				res.json(collector);
			},
		},
		{
			method: 'get',
			path: '/collectors/:collectorId/items',
			access: 'account',
			handle: async (req, res) => {
				const { collectorId } = parse(address, req.params);
				const items = await readItems(database, files, {
					ownerId: collectorId,
				});
				res.json(
					items.map((item): VisitedItem => ({
						...toPublicItem(item),
						addedAt: item.addedAt,
					}))
				);
			},
		},
		{
			method: 'get',
			path: '/follows',
			access: 'account',
			handle: async (_req, res, account) => {
				res.json(await readFollowed(dependencies, account.id));
			},
		},
		{
			method: 'put',
			path: '/follows/:collectorId',
			access: 'account',
			handle: async (req, res, account) => {
				const { collectorId } = parse(address, req.params);
				let isNew: boolean;
				try {
					const added = await database
						.insert(follows)
						.values({
							followerId: account.id,
							followedId: collectorId,
						})
						.onConflictDoNothing()
						.returning({ id: follows.followedId });
					isNew = added.length > 0;
				} catch (error) {
					const constraint = violatedConstraint(error);
					if (
						constraint === 'follows_followed_id_profiles_user_id_fk'
					) {
						throw noSuchCollector();
					}
					if (
						constraint === 'follows_follower_id_profiles_user_id_fk'
					) {
						throw new BusinessError(
							'not_found',
							'Choose a username first.'
						);
					}
					if (constraint === 'follows_not_oneself') {
						throw new BusinessError(
							'invalid',
							'Nobody follows themselves.'
						);
					}
					throw error;
				}
				if (isNew) await notifier.followed(account.id, collectorId);
				res.status(204).end();
			},
		},
		{
			method: 'delete',
			path: '/follows/:collectorId',
			access: 'account',
			handle: async (req, res, account) => {
				const { collectorId } = parse(address, req.params);
				await database
					.delete(follows)
					.where(
						and(
							eq(follows.followerId, account.id),
							eq(follows.followedId, collectorId)
						)
					);
				res.status(204).end();
			},
		},
	];
}
