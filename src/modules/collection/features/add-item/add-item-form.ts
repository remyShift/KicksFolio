import { z } from 'zod';

import { isSize, type SizeUnit } from '@/kernel/shoe-size';
import { BRANDS, type FoundReference } from '@/modules/catalog';

import { ITEM_STATUSES } from '../../domain/item';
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

/** Turns what is typed into a draft. The messages are translation keys. */
export function addItemSchema(unit: SizeUnit, found: FoundReference | null) {
	const [minSize, maxSize] = SIZE_RANGE[unit];

	return z
		.object({
			photos: z
				.array(z.object({ id: z.string().optional(), uri: z.string() }))
				.min(1, error('images.required')),
			model: z
				.string()
				.trim()
				.min(2, error('model.min'))
				.refine(
					(model) => !namesABrand(model),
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
				isSize(size, unit, draftGender({ found, isForWomen })),
			{ path: ['size'], error: error('size.unknown') }
		)
		.transform(({ photos, brandId, size, ...values }): ItemDraft => ({
			...values,
			brand: BRANDS.find(({ id }) => `${id}` === brandId) ?? null,
			size: { value: size, unit },
			condition: Math.trunc(values.condition),
			pricePaid: values.pricePaid || null,
			description:
				values.description.replace(/<[^>]*>/g, '').trim() || null,
			pictures: photos.map(({ uri }) => uri),
			found,
		}));
}

export type AddItemValues = z.input<ReturnType<typeof addItemSchema>>;

/** The form as it opens, filled with what the search found. */
export function initialValues(found: FoundReference | null): AddItemValues {
	return {
		photos: found?.imageUrl ? [{ id: 'found', uri: found.imageUrl }] : [],
		model: found?.model ?? '',
		brandId: found?.brand?.id.toString() ?? '',
		status: found ? 'stocking' : 'rocking',
		size: '',
		condition: '',
		pricePaid: '',
		description: found?.description ?? '',
		hasOriginalBox: false,
		isDeadstock: false,
		isForWomen: false,
	};
}
