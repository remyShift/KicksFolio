import { z } from 'zod';

import { isInSizeRange, isSize, type SizeUnit } from '@/kernel/shoe-size';
import {
	type Brand,
	BRANDS,
	type FoundReference,
	isSku,
	normalizeSku,
} from '@/modules/catalog';
import type { Preferences } from '@/platform/preferences/preferences';
import { amountIn, toDollars } from '@/platform/preferences/price';

import { isSizeOf } from '../../domain/changed-item';
import { type Item, ITEM_STATUSES } from '../../domain/item';
import {
	genderOf,
	type ItemDraft,
	plainDescription,
} from '../../domain/new-item';
import { namesABrand, namesASize } from './model-name';

export const MAX_PHOTOS = 3;

const error = (key: string) => `collection.modal.form.errors.${key}`;
const toNumber = (text: string) => Number(text.replace(',', '.'));

export function toBrand(brandId: string): Brand | null {
	return BRANDS.find(({ id }) => `${id}` === brandId) ?? null;
}

type FormSubject = {
	/** What a search found, to add. Its name is accepted as it is. */
	found?: FoundReference | null;
	/** The item to change. What it already has is accepted as it is. */
	item?: Item | null;
};

/** Turns what is typed into a draft. The messages are translation keys. */
export function itemSchema(
	{ unit, currency }: Pick<Preferences, 'currency'> & { unit: SizeUnit },
	{ found = null, item = null }: FormSubject
) {
	const reference = item?.details.reference;
	const isKnownModel = (model: string) =>
		model === reference?.model || model === found?.model;

	/** Null when nothing was typed. A 0 is the price of a gift. */
	const toStoredPrice = (typed: number | null) => {
		if (typed === null) return null;
		const known = item?.pricePaid;
		// The form shows it rounded: untouched, it keeps its cents.
		if (known && typed === amountIn(currency, known)) return known;
		return toDollars(typed, currency);
	};

	return z
		.object({
			photos: z
				.array(
					z.object({
						id: z.string().optional(),
						uri: z.string(),
						isWhole: z.boolean().optional(),
					})
				)
				.min(reference?.imageUrl ? 0 : 1, error('images.required')),
			model: z
				.string()
				.trim()
				.min(2, error('model.min'))
				.refine(
					(model) => isKnownModel(model) || !namesABrand(model),
					error('model.brandInModel')
				)
				.refine(
					(model) => isKnownModel(model) || !namesASize(model),
					error('model.sizeInModel')
				),
			sku: z
				.string()
				.transform(normalizeSku)
				.refine(
					(sku) => !sku || isSku(sku),
					error('sku.notFoundOptional')
				),
			/** Empty for a brand the app does not know. */
			brandId: z.string(),
			status: z.enum(ITEM_STATUSES),
			size: z
				.string()
				.min(1, error('size.min'))
				.transform(toNumber)
				.refine(
					(size) => isInSizeRange(size, unit),
					error(unit === 'EU' ? 'size.eu' : 'size.us')
				)
				.refine((size) => (size * 2) % 1 === 0, error('size.multiple')),
			condition: z
				.string()
				.min(1, error('condition.min'))
				.transform(toNumber)
				.refine(
					(condition) => condition >= 1 && condition <= 10,
					error('condition.refine')
				),
			pricePaid: z
				.string()
				.transform((text) => (text.trim() ? toNumber(text) : null))
				.refine(
					(price) => price === null || price >= 0,
					error('price_paid.min')
				),
			description: z.string(),
			hasOriginalBox: z.boolean(),
			isDeadstock: z.boolean(),
			isForWomen: z.boolean(),
		})
		.refine(
			({ size, isForWomen }) =>
				isSize(size, unit, genderOf(isForWomen)) ||
				(item !== null && isSizeOf(item, { size, unit, isForWomen })),
			{ path: ['size'], error: error('size.unknown') }
		)
		.transform(({ photos, sku, brandId, size, ...values }): ItemDraft => ({
			...values,
			brand: toBrand(brandId),
			size: { value: size, unit },
			condition: Math.trunc(values.condition),
			pricePaid: toStoredPrice(values.pricePaid),
			description: plainDescription(values.description),
			typedSku: sku || null,
			pictures: photos.map(({ uri }) => uri),
			found,
		}));
}

export type ItemValues = z.input<ReturnType<typeof itemSchema>>;
