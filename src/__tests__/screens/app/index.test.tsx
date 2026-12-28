import { router } from 'expo-router';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import Index from '@/app/(app)/(tabs)/index';
import { useSession } from '@/contexts/authContext';
import { type Item, toItem } from '@/modules/collection';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import { ACCOUNT_ID } from '@/modules/collection/shared/render-in-collection';
import { useModalStore } from '@/store/useModalStore';

import { renderInApp } from '../../support/render-in-app';
import { mockSneakers } from './appSetup';

// The setup file replaces it.
jest.unmock('@/store/useModalStore');

const itemsOf = (count: number): Item[] =>
	Array.from({ length: count }, (_, index) =>
		toItem({
			...mockSneakers[0],
			id: `${index}`,
			user_id: ACCOUNT_ID,
		})
	);

const stillLoading = {
	...createMemoryItems([]),
	ownedBy: () => new Promise<never>(() => {}),
};

async function setup(items: Item[]) {
	await renderInApp(<Index />, { items: createMemoryItems(items) });
}

describe('Index', () => {
	beforeEach(() => {
		jest.clearAllMocks();
		(useSession as jest.Mock).mockReturnValue({
			user: { id: ACCOUNT_ID },
		});
		useModalStore.setState({ isVisible: false });
	});

	it('should render the browse button if user havent friends', async () => {
		await setup([]);

		expect(await screen.findByText('Browse')).toBeOnTheScreen();
	});

	it('should navigate to user page when collection card is pressed', async () => {
		await setup([]);

		await fireEvent.press(screen.getByTestId('collection-card'));

		expect(router.push).toHaveBeenCalledWith('/(app)/(tabs)/profile');
	});

	it.each([
		[0, 0, 4],
		[1, 1, 3],
		[2, 2, 2],
		[3, 3, 1],
		[4, 4, 0],
		[5, 4, 0],
	])(
		'should display %i sneakers as %i pictures and %i empty slots',
		async (count, pictures, emptySlots) => {
			await setup(itemsOf(count));

			await waitFor(() =>
				expect(screen.queryAllByTestId('sneaker-image')).toHaveLength(
					pictures
				)
			);
			expect(screen.queryAllByTestId('empty-slot')).toHaveLength(
				emptySlots
			);
		}
	);

	describe('invitation to add a first sneaker', () => {
		beforeEach(() => jest.useFakeTimers());
		afterEach(() => jest.useRealTimers());

		it.each([
			['opens on an empty collection', createMemoryItems([]), true],
			['waits for the collection to load', stillLoading, false],
			['leaves a collector alone', createMemoryItems(itemsOf(1)), false],
		])('%s', async (_, items, isVisible) => {
			await renderInApp(<Index />, { items });

			await act(async () => {
				await jest.runAllTimersAsync();
			});

			expect(useModalStore.getState().isVisible).toBe(isVisible);
		});

		it('stays closed once closed', async () => {
			// A new object each time, as the real session gives.
			(useSession as jest.Mock).mockImplementation(() => ({
				user: { id: ACCOUNT_ID },
			}));
			await renderInApp(<Index />, { items: createMemoryItems([]) });
			await act(async () => {
				await jest.runAllTimersAsync();
			});

			await act(async () => useModalStore.setState({ isVisible: false }));
			await act(async () => {
				await jest.runAllTimersAsync();
			});

			expect(useModalStore.getState().isVisible).toBe(false);
		});
	});
});
