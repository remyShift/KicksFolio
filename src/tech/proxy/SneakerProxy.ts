import { supabase } from '@/config/supabase/supabase';
import { SneakerHandlerInterface } from '@/domain/SneakerHandler';
import { Gender, SizeUnit, toBothUnits } from '@/kernel/shoe-size';
import { DbCollectionWithSneaker } from '@/types/database';
import { Sneaker } from '@/types/sneaker';
import { mapDbCollectionToSneaker } from '@/utils/mappers';

class SneakerProxy implements SneakerHandlerInterface {
	async update(
		collectionId: string,
		updates: Partial<Sneaker & { size?: number }>,
		currentUnit?: SizeUnit
	): Promise<Sneaker> {
		const { data: existingCollection, error: checkError } = await supabase
			.from('collections')
			.select('id, sneaker_id')
			.eq('id', collectionId)
			.single();

		if (checkError) {
			console.error(
				'❌ SneakerHandler.update: Collection check failed:',
				checkError
			);
			if (checkError.code === 'PGRST116') {
				throw new Error(
					`Collection not found with id: ${collectionId}`
				);
			}
			throw checkError;
		}

		if (!existingCollection) {
			throw new Error(`Collection not found with id: ${collectionId}`);
		}

		const {
			brand_id,
			model,
			gender,
			sku,
			description,
			size,
			...collectionUpdates
		} = updates;

		if (updates.size) {
			let size_eu: number, size_us: number;

			try {
				const result = toBothUnits(
					updates.size,
					(updates.gender as Gender) || 'men',
					currentUnit
				);
				size_eu = result.eu;
				size_us = result.us;
				collectionUpdates.size_eu = size_eu;
				collectionUpdates.size_us = size_us;
			} catch (error) {
				console.error('❌ Size conversion error:', error);
				if (error instanceof Error) {
					throw new Error(
						`Erreur de conversion de taille: ${error.message}`
					);
				} else {
					throw new Error('Erreur de conversion de taille inconnue');
				}
			}
		}

		if (Object.keys(collectionUpdates).length > 0) {
			const { error: collectionError } = await supabase
				.from('collections')
				.update(collectionUpdates)
				.eq('id', collectionId);

			if (collectionError) throw collectionError;
		}

		if (
			brand_id ||
			model ||
			gender ||
			sku !== undefined ||
			description !== undefined
		) {
			const { data: collection, error: getError } = await supabase
				.from('collections')
				.select('sneaker_id')
				.eq('id', collectionId)
				.single();

			if (getError) throw getError;
			if (!collection) throw new Error('Collection not found');

			const sneakerUpdates: Partial<{
				brand_id: number;
				model: string;
				gender: string;
				sku: string;
				description: string;
			}> = {};
			if (brand_id) sneakerUpdates.brand_id = brand_id;
			if (model) sneakerUpdates.model = model;
			if (gender) sneakerUpdates.gender = gender;
			if (sku !== undefined) sneakerUpdates.sku = sku;
			if (description !== undefined && description !== null)
				sneakerUpdates.description = description;

			const { error: sneakerError } = await supabase
				.from('sneakers')
				.update(sneakerUpdates)
				.eq('id', collection.sneaker_id);

			if (sneakerError) throw sneakerError;
		}

		const { data, error } = await supabase
			.from('collections')
			.select(
				`
				*,
				sneakers (
					id,
					brand_id,
					model,
					gender,
					sku,
					description,
					image,
					brands (
						id,
						name
					)
				)
			`
			)
			.eq('id', collectionId)
			.single();

		if (error) {
			console.error('❌ SneakerHandler.update: Error occurred:', error);
			if (error.code === 'PGRST116') {
				const { data: retryData, error: retryError } = await supabase
					.from('collections')
					.select(
						`
						*,
						sneakers (
							id,
							brand_id,
							model,
							gender,
							sku,
							description,
							image,
							brands (
								id,
								name
							)
						)
					`
					)
					.eq('id', collectionId)
					.maybeSingle();

				if (retryError) {
					console.error(
						'❌ SneakerHandler.update: Retry failed:',
						retryError
					);
					throw retryError;
				}

				if (!retryData) {
					throw new Error(
						`Collection not found with id: ${collectionId}`
					);
				}

				return mapDbCollectionToSneaker(
					retryData as DbCollectionWithSneaker
				);
			}
			throw error;
		}
		if (!data) throw new Error('Updated collection not found');

		return mapDbCollectionToSneaker(data as DbCollectionWithSneaker);
	}

	async getReferenceImage(collectionId: string): Promise<string | null> {
		const { data: existingCollection, error } = await supabase
			.from('collections')
			.select(
				`
				*,
				sneakers (
					image
				)
			`
			)
			.eq('id', collectionId)
			.single();

		if (error) throw error;

		if (!existingCollection?.sneakers?.image) {
			return null;
		}

		return existingCollection.sneakers.image.uri;
	}
}

export const sneakerProxy = new SneakerProxy();
