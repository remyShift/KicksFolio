import type { FoundReference } from '@/modules/catalog';

import type { ItemValues } from '../../shared/item-form/item-schema';

/** The form as it opens, filled with what the search found. */
export function initialValues(found: FoundReference | null): ItemValues {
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
		isForWomen: found?.gender === 'women',
	};
}
