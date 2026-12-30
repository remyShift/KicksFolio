import type { FoundReference } from '@/modules/catalog';

import type { ItemValues } from '../../shared/item-form/item-schema';

/** The form as it opens, filled with what the search found. */
export function initialValues(
	found: FoundReference | null,
	sku = ''
): ItemValues {
	return {
		photos: found?.imageUrl
			? [{ id: 'found', uri: found.imageUrl, isWhole: true }]
			: [],
		model: found?.model ?? '',
		sku,
		brandId: found?.brand?.id.toString() ?? '',
		status: found ? 'stocking' : 'rocking',
		size: '',
		condition: '',
		pricePaid: '',
		note: '',
		hasOriginalBox: false,
		isDeadstock: false,
		isForWomen: found?.gender === 'women',
	};
}
