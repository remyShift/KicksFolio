import { BrandId, type Sneaker, SneakerStatus } from '@/types/sneaker';

import type { Wish } from '../../domain/wish';

/**
 * The cards and the detail modal still read a `Sneaker`, with a size and a condition a wish does not have.
 * Goes away when browse-items and view-item replace them.
 */
export function toLegacySneaker({ reference, addedAt }: Wish): Sneaker {
	return {
		id: reference.id,
		model: reference.model,
		brand_id: reference.brand?.id ?? BrandId.Other,
		brand: reference.brand ?? undefined,
		description: reference.description ?? '',
		sku: reference.sku ?? '',
		gender: reference.gender ?? undefined,
		images: reference.imageUrl
			? [
					{
						id: 'reference-image',
						uri: reference.imageUrl,
						type: 'reference',
					},
				]
			: [],
		wishlist_added_at: addedAt,
		user_id: '',
		size_eu: 0,
		size_us: 0,
		condition: 0,
		status_id: SneakerStatus.ROCKING,
		price_paid: 0,
		estimated_value: 0,
		og_box: false,
		ds: false,
	};
}
