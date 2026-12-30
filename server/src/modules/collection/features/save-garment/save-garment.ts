import type { Garment } from '@/modules/collection/domain/garment';

import { type Files, forgetFiles } from '../../../../kernel/files';
import { type Brands, findBrand } from '../../../catalog';
import type { Clothes, SavedGarment } from '../../domain/clothes';
import { type Photos, setPhotos } from '../../domain/photos';

type Stores = { clothes: Clothes; photos: Photos };

type Ports = {
	/** Keeps everything that the work saves, or nothing when it fails. */
	together: <Result>(
		work: (stores: Stores) => Promise<Result>
	) => Promise<Result>;
	files: Pick<Files, 'remove'>;
	brands: Brands;
};

export type GarmentToSave = Omit<
	SavedGarment,
	'brandId' | 'unverifiedBrand'
> & {
	brand: string | null;
	/** The ids of photos already sent, in order. */
	photos: string[];
};

/** Adds a garment, or changes the one that `garmentId` names. */
export const saveGarment =
	({ together, files, brands }: Ports) =>
	async (
		{ ownerId, garmentId }: { ownerId: string; garmentId?: string },
		{ photos: photoIds, brand: typed, ...said }: GarmentToSave
	): Promise<Garment> => {
		const brand = typed ? findBrand(await brands.list(), typed) : null;
		const garment = {
			...said,
			brandId: brand?.id ?? null,
			unverifiedBrand: brand ? null : typed,
		};
		const { saved, lost } = await together(async ({ clothes, photos }) => {
			if (garmentId) await clothes.claim(ownerId, garmentId);
			const id = garmentId ?? crypto.randomUUID();
			await clothes.save(ownerId, id, garment);
			const lostPaths = await setPhotos(
				photos,
				{ ownerId, itemId: id },
				photoIds
			);
			const found = await clothes.find(ownerId, id);
			return { saved: found!, lost: lostPaths };
		});
		// Only now: a file cannot come back if the rest is undone.
		await forgetFiles(files, lost);
		return saved;
	};
