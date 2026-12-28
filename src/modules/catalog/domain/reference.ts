import type { Brand } from './brand';

/** A sneaker model of the catalogue, shared by everyone. */
export type Reference = {
	id: string;
	brand: Brand | null;
	model: string;
	sku: string | null;
	gender: 'men' | 'women' | null;
	description: string | null;
	imageUrl: string | null;
};

/** "Air Max 90" is "air  max 90", however its owner types it. */
export function isSameModel(one: string, other: string): boolean {
	const normalize = (model: string) =>
		model.trim().toLowerCase().replace(/\s+/g, ' ');
	return normalize(one) === normalize(other);
}
