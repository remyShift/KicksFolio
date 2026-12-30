import type { Garment } from '@/modules/collection/domain/garment';

/** What others see of a garment, once its owner shares it. Names each field: a new one stays private until it is added here. */
export function toPublicGarment(garment: Garment) {
	const { id, type, color, name, brand, isUnbranded, size } = garment;
	const { hasTags, condition, status, photos } = garment;
	return {
		id,
		type,
		color,
		name,
		brand,
		isUnbranded,
		size,
		hasTags,
		condition,
		status,
		photos,
	};
}
