import type { CompleteReference } from '../../../catalog';
import type { Wishes } from '../../domain/wishes';

/** Once wished, a reference without a picture gets one, when it can be found. */
export function addWish({
	wishes,
	complete,
}: {
	wishes: Wishes;
	complete: CompleteReference;
}) {
	return async (accountId: string, referenceId: string) => {
		await wishes.add(accountId, referenceId);
		await complete(accountId, referenceId);
	};
}
