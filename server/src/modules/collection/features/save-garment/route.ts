import { z } from 'zod';

import {
	GARMENT_COLORS,
	GARMENT_TYPES,
	toLabelSize,
} from '@/modules/collection/domain/garment';
import {
	ITEM_STATUSES,
	MAX_NOTE_LENGTH,
} from '@/modules/collection/domain/item';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import { isBrandName } from '../../../catalog';
import { saveGarment } from './save-garment';

const MAX_NAME_LENGTH = 100;
const MAX_BRAND_LENGTH = 50;
const MAX_SIZE_LENGTH = 20;

/** Null when it is missing or blank. */
const textUpTo = (length: number) =>
	z
		.string()
		.trim()
		.max(length)
		.nullable()
		.default(null)
		.transform((text) => text || null);

const labelSize = z
	.string()
	.max(MAX_SIZE_LENGTH)
	.transform((typed, context) => {
		const size = toLabelSize(typed);
		if (size === null) context.addIssue('No label has this size.');
		return size;
	});

const garmentSchema = z
	.object({
		type: z.enum(GARMENT_TYPES),
		color: z.enum(GARMENT_COLORS),
		name: textUpTo(MAX_NAME_LENGTH),
		brand: textUpTo(MAX_BRAND_LENGTH).refine(
			(typed) => typed === null || isBrandName(typed),
			'It names no brand.'
		),
		isUnbranded: z.boolean().default(false),
		condition: z.int().min(1).max(10).nullable().default(null),
		status: z.enum(ITEM_STATUSES).nullable().default(null),
		pricePaid: z.number().min(0).max(99_999_999).nullable().default(null),
		note: textUpTo(MAX_NOTE_LENGTH),
		size: labelSize.nullable().default(null),
		hasTags: z.boolean().default(false),
		/** The ids of photos already sent, in order. */
		photos: z.array(z.uuid()).min(1).max(10),
	})
	.refine(
		({ brand, isUnbranded }) => !(brand && isUnbranded),
		'It has a brand, or none.'
	);

const addressSchema = z.object({ garmentId: z.uuid() });

export function saveGarmentRoutes(
	ports: Parameters<typeof saveGarment>[0]
): Route[] {
	const save = saveGarment(ports);

	return [
		{
			method: 'post',
			path: '/clothes',
			access: 'account',
			handle: async (req, res, { id: ownerId }) => {
				const garment = parse(garmentSchema, req.body);
				res.status(201).json(await save({ ownerId }, garment));
			},
		},
		{
			method: 'put',
			path: '/clothes/:garmentId',
			access: 'account',
			handle: async (req, res, { id: ownerId }) => {
				const { garmentId } = parse(addressSchema, req.params);
				const garment = parse(garmentSchema, req.body);
				res.json(await save({ ownerId, garmentId }, garment));
			},
		},
	];
}
