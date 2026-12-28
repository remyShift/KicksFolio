import type { Reference } from '@/modules/catalog/domain/reference';

import type { Wish } from '../domain/wish';
import type { WishRepository } from '../domain/wish-repository';

/** `catalog` holds the references that can be wished. */
export function createMemoryWishes(catalog: Reference[]): WishRepository {
	const wishesByAccount = new Map<string, Wish[]>();
	let additions = 0;

	const read = (accountId: string) => wishesByAccount.get(accountId) ?? [];

	return {
		async list(accountId) {
			return read(accountId);
		},
		async add(accountId, referenceId) {
			const wishes = read(accountId);
			if (wishes.some((wish) => wish.reference.id === referenceId)) {
				return;
			}
			const reference = catalog.find(({ id }) => id === referenceId);
			if (!reference) throw new Error(`No reference ${referenceId}`);

			const addedAt = new Date(additions++).toISOString();
			wishesByAccount.set(accountId, [{ reference, addedAt }, ...wishes]);
		},
		async remove(accountId, referenceId) {
			wishesByAccount.set(
				accountId,
				read(accountId).filter(
					(wish) => wish.reference.id !== referenceId
				)
			);
		},
	};
}
