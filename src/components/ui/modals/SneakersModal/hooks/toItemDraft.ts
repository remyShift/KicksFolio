import { SizeUnit } from '@/kernel/shoe-size';
import { findBrand } from '@/modules/catalog';
import { ItemDraft } from '@/modules/collection';
import { SneakerStatus } from '@/types/sneaker';
import { createSneakerSchema, SneakerFormData } from '@/validation/sneaker';
import { sneakerBrandOptions } from '@/validation/utils';

const STATUSES: Record<number, ItemDraft['status']> = {
	[SneakerStatus.ROCKING]: 'rocking',
	[SneakerStatus.SELLING]: 'selling',
	[SneakerStatus.STOCKING]: 'stocking',
};

interface Found {
	estimatedValue: number | null;
	gender: string | null;
	sku: string | null;
}

/** What the add form holds, in the words of the collection. */
export function toItemDraft(
	formData: SneakerFormData,
	unit: SizeUnit,
	{ estimatedValue, gender, sku }: Found
): ItemDraft {
	const data = createSneakerSchema().parse(formData);
	const brand = sneakerBrandOptions.find(
		({ value }) => value === data.brand_id.toString()
	);
	// The form gives an id to the photos of the owner only.
	const foundImage = data.images.find(({ id }) => id === '');

	return {
		brand: findBrand(brand?.label ?? ''),
		model: data.model,
		description: data.description || null,
		size: { value: parseFloat(data.size), unit },
		isForWomen: data.is_women ?? false,
		condition: parseInt(data.condition, 10),
		status: STATUSES[data.status_id],
		pricePaid: data.price_paid ? parseFloat(data.price_paid) : null,
		hasOriginalBox: data.og_box ?? false,
		isDeadstock: data.ds ?? false,
		pictures: data.images.map(({ uri }) => uri),
		found: {
			sku: sku || null,
			gender: gender === 'men' || gender === 'women' ? gender : null,
			imageUrl: foundImage?.uri ?? null,
			estimatedValue: estimatedValue || null,
		},
	};
}
