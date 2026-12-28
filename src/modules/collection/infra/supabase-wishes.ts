import type { SupabaseClient } from '@supabase/supabase-js';

import type { Reference } from '@/modules/catalog';

import type { WishRepository } from '../domain/wish-repository';

type SneakerRow = {
	id: string;
	model: string | null;
	sku: string | null;
	gender: string | null;
	description: string | null;
	image: { uri?: string } | null;
	brands: { id: number; name: string } | null;
};

function toReference(row: SneakerRow): Reference {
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

export function createSupabaseWishes(supabase: SupabaseClient): WishRepository {
	return {
		async list(accountId) {
			const { data: wishes, error } = await supabase
				.from('wishlists')
				.select('created_at, sneaker_id')
				.eq('user_id', accountId)
				.order('created_at', { ascending: false });

			if (error) throw error;
			if (wishes.length === 0) return [];

			const { data: sneakers, error: sneakersError } = await supabase
				.from('sneakers')
				.select(
					'id, model, sku, gender, description, image, brands (id, name)'
				)
				.in(
					'id',
					wishes.map((wish) => wish.sneaker_id)
				)
				.overrideTypes<SneakerRow[], { merge: false }>();

			if (sneakersError) throw sneakersError;

			const sneakersById = new Map(sneakers.map((row) => [row.id, row]));

			return wishes.flatMap((wish) => {
				const sneaker = sneakersById.get(wish.sneaker_id);
				return sneaker
					? [
							{
								reference: toReference(sneaker),
								addedAt: wish.created_at,
							},
						]
					: [];
			});
		},

		async add(accountId, referenceId) {
			const { data: existing, error: readError } = await supabase
				.from('wishlists')
				.select('id')
				.eq('user_id', accountId)
				.eq('sneaker_id', referenceId)
				.limit(1);

			if (readError) throw readError;
			if (existing.length > 0) return;

			const { error } = await supabase
				.from('wishlists')
				.insert({ user_id: accountId, sneaker_id: referenceId });

			if (error) throw error;
		},

		async remove(accountId, referenceId) {
			const { error } = await supabase
				.from('wishlists')
				.delete()
				.eq('user_id', accountId)
				.eq('sneaker_id', referenceId);

			if (error) throw error;
		},
	};
}
