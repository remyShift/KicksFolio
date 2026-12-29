import { z } from 'zod';

import type { Database } from '../../database/database';
import type { Files } from '../../files/files';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import type { Notifier } from '../notifications/notifier';
import { itemSchema, readItems, removeItem, writeItem } from './items';
import { receivePhoto } from './photos';

const itemAddress = z.object({ itemId: z.uuid() });

export function collectionRoutes(dependencies: {
	database: Database;
	files: Files;
	notifier: Notifier;
}): Route[] {
	const { database, files, notifier } = dependencies;

	return [
		{
			method: 'get',
			path: '/items',
			access: 'account',
			handle: async (_req, res, account) => {
				res.json(
					await readItems(database, files, { ownerId: account.id })
				);
			},
		},
		{
			method: 'post',
			path: '/items',
			access: 'account',
			handle: async (req, res, account) => {
				const item = await writeItem(
					dependencies,
					{ ownerId: account.id },
					parse(itemSchema, req.body)
				);
				await notifier.itemAdded(account.id);
				res.status(201).json(item);
			},
		},
		{
			method: 'put',
			path: '/items/:itemId',
			access: 'account',
			handle: async (req, res, account) => {
				const { itemId } = parse(itemAddress, req.params);
				const item = await writeItem(
					dependencies,
					{ ownerId: account.id, itemId },
					parse(itemSchema, req.body)
				);
				res.json(item);
			},
		},
		{
			method: 'delete',
			path: '/items/:itemId',
			access: 'account',
			handle: async (req, res, account) => {
				const { itemId } = parse(itemAddress, req.params);
				await removeItem(dependencies, { ownerId: account.id, itemId });
				res.status(204).end();
			},
		},
		{
			// Before the item, which then names its photos.
			method: 'post',
			path: '/photos',
			access: 'account',
			limit: { calls: 200, seconds: 3600 },
			handle: async (req, res, account) => {
				res.status(201).json(
					await receivePhoto(dependencies, account.id, req, res)
				);
			},
		},
	];
}
