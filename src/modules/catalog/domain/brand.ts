export type Brand = {
	id: number;
	name: string;
};

/** The brands the app knows, in the order it offers them. */
export const BRANDS: Brand[] = [
	{ id: 1, name: 'Nike' },
	{ id: 2, name: 'Adidas' },
	{ id: 5, name: 'Puma' },
	{ id: 9, name: 'Vans' },
	{ id: 3, name: 'Converse' },
	{ id: 6, name: 'Jordan' },
	{ id: 4, name: 'New Balance' },
	{ id: 7, name: 'Asics' },
	{ id: 8, name: 'Reebok' },
];

/** Also the name of its models: the "Air Jordan 1" has no other. */
export const BRAND_IN_ITS_MODELS = 'Jordan';

export function findBrand(name: string): Brand | null {
	const wanted = name.trim().toLowerCase();
	return BRANDS.find((brand) => brand.name.toLowerCase() === wanted) ?? null;
}

/** "Nike Air Max 90" is the model "Air Max 90" of Nike, and "adidas Samba OG" is "Samba OG" of Adidas. */
export function modelFromTitle(title: string, brand: Brand | null): string {
	if (!brand || brand.name === BRAND_IN_ITS_MODELS) return title.trim();
	return title.replace(new RegExp(`\\b${brand.name}\\b`, 'i'), '').trim();
}
