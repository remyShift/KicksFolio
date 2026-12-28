export type Brand = {
	id: number;
	name: string;
};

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
