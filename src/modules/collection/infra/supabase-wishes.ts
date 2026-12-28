import type { SupabaseClient } from '@supabase/supabase-js';

import type { WishRepository } from '../domain/wish-repository';
import {
	SNEAKER_COLUMNS,
	type SneakerRow,
	toReference,
} from './supabase-references';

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
				.select(SNEAKER_COLUMNS)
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
