import type { Reference } from '@/modules/catalog/domain/reference';

import { BusinessError } from '../../../kernel/business-error';
import type { Wishes } from '../domain/wishes';

type Stored = { accountId: string; reference: Reference; addedAt: string };

/** For tests. `known` is the catalogue. */
export function createMemoryWishes(known: Reference[] = []): Wishes {
	let all: Stored[] = [];
	const isWish = (wish: Stored, accountId: string, referenceId: string) =>
		wish.accountId === accountId && wish.reference.id === referenceId;

	return {
		list: async (accountId) =>
			all
				.filter((wish) => wish.accountId === accountId)
				.map(({ reference, addedAt }) => ({ reference, addedAt })),
		async add(accountId, referenceId) {
			const reference = known.find(({ id }) => id === referenceId);
			if (!reference) {
				throw new BusinessError('not_found', 'No such reference.');
			}
			if (all.some((wish) => isWish(wish, accountId, referenceId))) {
				return;
			}
			const addedAt = new Date().toISOString();
			all.unshift({ accountId, reference, addedAt });
		},
		async remove(accountId, referenceId) {
			all = all.filter((wish) => !isWish(wish, accountId, referenceId));
		},
	};
}
