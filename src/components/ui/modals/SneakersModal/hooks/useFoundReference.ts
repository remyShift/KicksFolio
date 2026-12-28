import type { FoundReference } from '@/modules/catalog';
import { useModalStore } from '@/store/useModalStore';

/** Fills the add form with what a search found, and opens it. */
export function useFoundReference() {
	const setFetchedSneaker = useModalStore((state) => state.setFetchedSneaker);
	const setModalStep = useModalStore((state) => state.setModalStep);

	return (reference: FoundReference) => {
		setFetchedSneaker({
			model: reference.model,
			brand: reference.brand?.name ?? 'Other',
			sku: reference.sku ?? '',
			description: reference.description ?? '',
			gender: reference.gender ?? '',
			estimated_value: reference.estimatedValue ?? 0,
			image: { uri: reference.imageUrl ?? '' },
		});
		setModalStep('addFormImages');
	};
}
