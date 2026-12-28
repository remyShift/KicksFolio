import { renderHook, waitFor } from '@testing-library/react-native';

import { useSneakerNeighbours } from '@/components/ui/modals/SneakersModal/hooks/useSneakerNeighbours';
import { toItem } from '@/modules/collection';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	collectionWrapper,
} from '@/modules/collection/shared/render-in-collection';
import { useModalStore } from '@/store/useModalStore';
import { Sneaker } from '@/types/sneaker';

import { mockSneakers } from '../screens/app/appSetup';

// The setup file replaces it.
jest.unmock('@/store/useModalStore');

const sneaker = (id: string, model = id): Sneaker => ({
	...mockSneakers[0],
	user_id: ACCOUNT_ID,
	id,
	model,
});
const [A, B, C] = ['a', 'b', 'c'].map((id) => sneaker(id));

async function setup(
	currentSneaker: Sneaker,
	contextSneakers: Sneaker[] | null,
	mine: Sneaker[] = []
) {
	useModalStore.setState({ currentSneaker, contextSneakers });
	const items = createMemoryItems(mine.map(toItem));

	const { result } = await renderHook(() => useSneakerNeighbours(), {
		wrapper: collectionWrapper({ items }),
	});

	return () => [result.current.previous?.model, result.current.next?.model];
}

describe('useSneakerNeighbours', () => {
	it.each([
		[B, ['c', 'a']],
		[C, ['a', 'b']],
		[A, ['b', 'c']],
	])('follows the order of the screen, and loops', async (from, expected) => {
		const neighbours = await setup(from, [C, B, A]);

		expect(neighbours()).toEqual(expected);
	});

	it('gives my sneaker as it is now, not as it was when the modal opened', async () => {
		const edited = sneaker('b', 'edited');
		const neighbours = await setup(A, [A, B, C], [A, edited]);

		await waitFor(() => expect(neighbours()).toEqual(['c', 'edited']));
	});

	it('goes through my collection when the modal opened without a list', async () => {
		const neighbours = await setup(A, null, [A, B]);

		await waitFor(() => expect(neighbours()).toEqual(['b', 'b']));
	});

	it('has none for a sneaker out of the list', async () => {
		const neighbours = await setup(A, [B, C]);

		expect(neighbours()).toEqual([undefined, undefined]);
	});
});
