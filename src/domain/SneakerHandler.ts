import { SizeUnit } from '@/kernel/shoe-size';
import { Sneaker } from '@/types/sneaker';

export interface SneakerHandlerInterface {
	update: (
		collectionId: string,
		updates: Partial<Sneaker & { size?: number }>,
		currentUnit?: SizeUnit
	) => Promise<Sneaker>;
	getReferenceImage: (collectionId: string) => Promise<string | null>;
}

export class SneakerHandler {
	constructor(private readonly sneakerProxy: SneakerHandlerInterface) {}

	update = async (
		collectionId: string,
		updates: Partial<Sneaker & { size?: number }>,
		currentUnit: SizeUnit = 'EU'
	) => {
		return this.sneakerProxy
			.update(collectionId, updates, currentUnit)
			.then((sneaker) => {
				return sneaker;
			})
			.catch((error) => {
				console.error(
					'❌ SneakerHandler.update: Error occurred:',
					error
				);
				throw error;
			});
	};

	getReferenceImage = async (collectionId: string) => {
		return this.sneakerProxy
			.getReferenceImage(collectionId)
			.then((imageUri) => {
				return imageUri;
			})
			.catch((error) => {
				console.error(
					'❌ SneakerHandler.getReferenceImage: Error occurred:',
					error
				);
				throw error;
			});
	};
}
