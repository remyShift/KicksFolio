import { z } from 'zod';

import {
	ITEM_STATUSES,
	MAX_NOTE_LENGTH,
} from '@/modules/collection/domain/item';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import { DEFAULT_GENDER, MAX_LENGTH } from '../../../catalog';
import { saveItem } from './save-item';

const model = z.string().trim().min(1).max(MAX_LENGTH.model);

const amount = z.number().min(0).max(99_999_999).nullable();

/** What someone says of a sneaker. Its picture is not read: the catalogue is shared by everyone. */
const describedReference = z.object({
	brand: z.object({ id: z.int() }).nullable(),
	model,
	sku: z.string().trim().toUpperCase().max(MAX_LENGTH.sku).nullable(),
	gender: z
		.enum(['men', 'women'])
		.nullable()
		.transform((gender) => gender ?? DEFAULT_GENDER),
	description: z.string().trim().max(MAX_LENGTH.description).nullable(),
});

const itemSchema = z.object({
	condition: z.int().min(1).max(10),
	status: z.enum(ITEM_STATUSES),
	pricePaid: amount,
	estimatedValue: amount,
	/** Missing from an app that does not know the notes, which must not erase one. */
	note: z
		.string()
		.trim()
		.max(MAX_NOTE_LENGTH)
		.nullish()
		.transform((note) => (note === undefined ? note : note || null)),
	/** The ids of photos already sent, in order. */
	photos: z
		.array(z.uuid())
		.max(10)
		.refine((ids) => new Set(ids).size === ids.length),
	details: z.object({
		size: z.object({
			EU: z.number().min(35).max(50).multipleOf(0.5),
			US: z.number().min(3).max(17).multipleOf(0.5),
		}),
		hasOriginalBox: z.boolean(),
		isDeadstock: z.boolean(),
		/** One of the catalogue, or a description to find or create it. */
		reference: z.union([
			z.object({ id: z.uuid(), model: model.optional() }),
			describedReference,
		]),
	}),
});

const addressSchema = z.object({ itemId: z.uuid() });

export function saveItemRoutes(ports: Parameters<typeof saveItem>[0]): Route[] {
	const save = saveItem(ports);

	return [
		{
			method: 'post',
			path: '/items',
			access: 'account',
			handle: async (req, res, account) => {
				const item = parse(itemSchema, req.body);
				res.status(201).json(await save({ ownerId: account.id }, item));
			},
		},
		{
			method: 'put',
			path: '/items/:itemId',
			access: 'account',
			handle: async (req, res, account) => {
				const { itemId } = parse(addressSchema, req.params);
				const item = parse(itemSchema, req.body);
				res.json(await save({ ownerId: account.id, itemId }, item));
			},
		},
	];
}
