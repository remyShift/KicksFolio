import type { SizeUnit } from '@/kernel/shoe-size';
import { BRANDS } from '@/modules/catalog';
import type { Currency } from '@/platform/preferences/preferences';
import { amountIn } from '@/platform/preferences/price';

import type { Item } from '../../domain/item';
import { plainDescription } from '../../domain/new-item';
import type { ItemValues } from '../../shared/item-form/item-schema';

const toText = (value: number | null) => (value === null ? '' : `${value}`);

/** The form as it opens, filled with the item. */
export function currentValues(
	item: Item,
	unit: SizeUnit,
	currency: Currency
): ItemValues {
	const { reference, size, hasOriginalBox, isDeadstock } = item.details;
	const isKnownBrand = BRANDS.some(({ id }) => id === reference.brand?.id);

	return {
		photos: item.photos.map(({ id, url }) => ({ id, uri: url })),
		model: reference.model,
		sku: '',
		brandId: isKnownBrand ? `${reference.brand?.id}` : '',
		status: item.status,
		size: toText(size[unit]),
		condition: toText(item.condition),
		pricePaid: toText(
			item.pricePaid === null ? null : amountIn(currency, item.pricePaid)
		),
		description: plainDescription(reference.description) ?? '',
		hasOriginalBox,
		isDeadstock,
		isForWomen: reference.gender === 'women',
	};
}
