import type { FoundReference } from '@/modules/catalog';

import { plainDescription } from '../../domain/new-item';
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
		description: plainDescription(found?.description ?? null) ?? '',
		hasOriginalBox: false,
		isDeadstock: false,
		isForWomen: found?.gender === 'women',
	};
}
