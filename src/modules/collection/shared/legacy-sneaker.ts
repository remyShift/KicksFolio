import { BrandId, type Sneaker, SneakerStatus } from '@/types/sneaker';

import type { Item, ItemStatus } from '../domain/item';

/**
 * `Sneaker` is the type of the code that has not moved yet: the add and edit forms, other collectors' profiles and
 * shared collections. This file goes away with the last of them.
 */

const STATUS_IDS: Record<ItemStatus, SneakerStatus> = {
	rocking: SneakerStatus.ROCKING,
	selling: SneakerStatus.SELLING,
	stocking: SneakerStatus.STOCKING,
};

function toStatus(id: number): ItemStatus {
	if (id === SneakerStatus.SELLING) return 'selling';
	if (id === SneakerStatus.STOCKING) return 'stocking';
	return 'rocking';
}

export function toLegacySneaker(item: Item): Sneaker {
	const { reference, size, hasOriginalBox, isDeadstock } = item.details;

	return {
		id: item.id,
		sneaker_id: reference.id,
		user_id: item.ownerId,
		model: reference.model,
		brand_id: reference.brand?.id ?? BrandId.Other,
		brand: reference.brand ?? undefined,
		sku: reference.sku ?? '',
		gender: reference.gender ?? '',
		description: reference.description ?? '',
		images: [
			...(reference.imageUrl
				? [
						{
							id: 'reference-image',
							uri: reference.imageUrl,
							type: 'reference' as const,
						},
					]
				: []),
			...item.photos.map(({ id, url }) => ({
				id,
				uri: url,
				type: 'personal' as const,
			})),
		],
		size_eu: size.EU,
		size_us: size.US,
		condition: item.condition,
		status_id: STATUS_IDS[item.status],
		price_paid: item.pricePaid ?? 0,
		estimated_value: item.estimatedValue ?? 0,
		og_box: hasOriginalBox,
		ds: isDeadstock,
		created_at: item.addedAt,
	};
}

export function toItem(sneaker: Sneaker): Item {
	const { gender, images = [] } = sneaker;
	const referenceImage = images.find(({ type }) => type === 'reference');

	return {
		id: sneaker.id,
		ownerId: sneaker.user_id,
		addedAt: sneaker.created_at ?? '',
		condition: Number(sneaker.condition) || 0,
		status: toStatus(sneaker.status_id),
		photos: images
			.filter((image) => image !== referenceImage)
			.map(({ id, uri }, index) => ({
				id: id || `personal-${index}`,
				url: uri,
			})),
		pricePaid: sneaker.price_paid || null,
		estimatedValue: sneaker.estimated_value || null,
		details: {
			reference: {
				id: sneaker.sneaker_id || sneaker.id,
				brand: sneaker.brand ?? null,
				model: sneaker.model,
				sku: sneaker.sku || null,
				gender: gender === 'men' || gender === 'women' ? gender : null,
				description: sneaker.description || null,
				imageUrl: referenceImage?.uri ?? null,
			},
			size: { EU: sneaker.size_eu || 0, US: sneaker.size_us || 0 },
			hasOriginalBox: sneaker.og_box ?? false,
			isDeadstock: sneaker.ds ?? false,
		},
	};
}
