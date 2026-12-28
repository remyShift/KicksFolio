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

/** "Air Force 1 '07" is "air  force 1 ’07", however its owner, or their phone, types it. */
export function isSameModel(one: string, other: string): boolean {
	const normalize = (model: string) =>
		model.trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
	return normalize(one) === normalize(other);
}
