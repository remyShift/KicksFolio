import type { Reference } from '@/modules/catalog';

export const SNEAKER_COLUMNS =
	'id, model, sku, gender, description, image, brands (id, name)';

export type SneakerRow = {
	id: string;
	model: string | null;
	sku: string | null;
	gender: string | null;
	description: string | null;
	image: { uri?: string } | null;
	brands: { id: number; name: string } | null;
};

export function toReference(row: SneakerRow): Reference {
	return {
		id: row.id,
		brand: row.brands,
		model: row.model ?? '',
		sku: row.sku || null,
		gender:
			row.gender === 'men' || row.gender === 'women' ? row.gender : null,
		description: row.description || null,
		imageUrl: row.image?.uri || null,
	};
}
