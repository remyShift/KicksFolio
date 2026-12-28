import { toLegacySneaker, useItems } from '@/modules/collection';
import { useModalStore } from '@/store/useModalStore';
import { Sneaker } from '@/types/sneaker';

/** The sneakers before and after the one on display. The list loops. */
export function useSneakerNeighbours(): {
	previous: Sneaker | null;
	next: Sneaker | null;
} {
	const currentSneaker = useModalStore((state) => state.currentSneaker);
	const contextSneakers = useModalStore((state) => state.contextSneakers);
	const { data: items = [] } = useItems();

	const mine = new Map(items.map((item) => [item.id, toLegacySneaker(item)]));
	// The context is a snapshot: my own sneakers may have been edited since.
	const sneakers = contextSneakers?.length
		? contextSneakers.map((sneaker) => mine.get(sneaker.id) ?? sneaker)
		: [...mine.values()];

	const index = sneakers.findIndex(({ id }) => id === currentSneaker?.id);
	if (index === -1) return { previous: null, next: null };

	return {
		previous: sneakers.at(index - 1) ?? null,
		next: sneakers[(index + 1) % sneakers.length],
	};
}
