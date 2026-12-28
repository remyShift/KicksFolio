import { z } from 'zod';

import { isSize, type SizeUnit } from '@/kernel/shoe-size';
import { type Brand, BRANDS, type FoundReference } from '@/modules/catalog';

import { isSizeOf } from '../../domain/changed-item';
import { type Item, ITEM_STATUSES } from '../../domain/item';
import { draftGender, type ItemDraft } from '../../domain/new-item';

export const MAX_PHOTOS = 3;

const SIZE_RANGE: Record<SizeUnit, [min: number, max: number]> = {
	EU: [35, 50],
	US: [3, 15.5],
};

const error = (key: string) => `collection.modal.form.errors.${key}`;
const toNumber = (text: string) => Number(text.replace(',', '.'));

function namesABrand(model: string): boolean {
	const words = model.toLowerCase().split(' ');
	return BRANDS.some(({ name }) => words.includes(name.toLowerCase()));
}

export function toBrand(brandId: string): Brand | null {
	return BRANDS.find(({ id }) => `${id}` === brandId) ?? null;
}

type FormSubject = {
	/** What a search found, to add. */
	found?: FoundReference | null;
	/** The item to change. What it already has is accepted as it is. */
	item?: Item | null;
};

/** Turns what is typed into a draft. The messages are translation keys. */
export function itemSchema(
	unit: SizeUnit,
	{ found = null, item = null }: FormSubject
) {
	const reference = item?.details.reference;
	const [minSize, maxSize] = SIZE_RANGE[unit];

	return z
		.object({
			photos: z
				.array(z.object({ id: z.string().optional(), uri: z.string() }))
				.min(reference?.imageUrl ? 0 : 1, error('images.required')),
			model: z
				.string()
				.trim()
				.min(2, error('model.min'))
				.refine(
					(model) =>
						model === reference?.model || !namesABrand(model),
					error('model.brandInModel')
				),
			/** Empty for a brand the app does not know. */
			brandId: z.string(),
			status: z.enum(ITEM_STATUSES),
			size: z
				.string()
				.min(1, error('size.min'))
				.transform(toNumber)
				.refine(
					(size) => size >= minSize && size <= maxSize,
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
				.transform(toNumber)
				.refine((price) => price >= 0, error('price_paid.min')),
			description: z.string(),
			hasOriginalBox: z.boolean(),
			isDeadstock: z.boolean(),
			isForWomen: z.boolean(),
		})
		.refine(
			({ size, isForWomen }) =>
				isSize(size, unit, draftGender({ found, isForWomen })) ||
				(item !== null && isSizeOf(item, { size, unit, isForWomen })),
			{ path: ['size'], error: error('size.unknown') }
		)
		.transform(({ photos, brandId, size, ...values }): ItemDraft => ({
			...values,
			brand: toBrand(brandId),
			size: { value: size, unit },
			condition: Math.trunc(values.condition),
			pricePaid: values.pricePaid || null,
			description:
				values.description.replace(/<[^>]*>/g, '').trim() || null,
			pictures: photos.map(({ uri }) => uri),
			found,
		}));
}

export type ItemValues = z.input<ReturnType<typeof itemSchema>>;
