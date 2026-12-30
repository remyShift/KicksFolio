import type { Garment } from '@/modules/collection/domain/garment';

/** What someone says of their garment. Its photos were sent before. */
export type SavedGarment = Omit<
	Garment,
	'id' | 'addedAt' | 'photos' | 'brand'
> & {
	brandId: number | null;
	/** One that the catalogue does not know. */
	unverifiedBrand: string | null;
};

/** The clothes that each account owns. */
export type Clothes = {
	/** Most recent first. */
	list(ownerId: string): Promise<Garment[]>;
	find(ownerId: string, garmentId: string): Promise<Garment | null>;
	/** Refuses the garment of someone else. Until the end of the transaction, nobody else can claim it. */
	claim(ownerId: string, garmentId: string): Promise<void>;
	/** Adds the garment, or replaces the one that has this id. */
	save(
		ownerId: string,
		garmentId: string,
		garment: SavedGarment
	): Promise<void>;
};
