import { router } from 'expo-router';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import Index from '@/app/(app)/(tabs)/(home)/index';
import { useSheet } from '@/composition/item-sheet/sheet';
import type { Item } from '@/modules/collection';
import { JORDAN } from '@/modules/collection/domain/item.fixtures';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import { TAB_BUTTON_OVERHANG } from '@/ui/buttons/TabAddButton';

import { renderInApp } from '../support/render-in-app';

const itemsOf = (count: number): Item[] =>
	Array.from({ length: count }, (_, index) => ({
		...JORDAN,
		id: `${index}`,
	}));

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
		useSheet.getState().close();
	});

	it('should render the browse button if user havent friends', async () => {
		await setup([]);

		expect(await screen.findByText('Browse')).toBeOnTheScreen();
	});

	it('should scroll past the button in the middle of the tab bar', async () => {
		await setup([]);

		const { contentContainerStyle } = screen.getByTestId('home').props;

		expect(contentContainerStyle.paddingBottom).toBeGreaterThanOrEqual(
			TAB_BUTTON_OVERHANG
		);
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
		])('%s', async (_, items, isOpen) => {
			await renderInApp(<Index />, { items });

			await act(async () => {
				await jest.runAllTimersAsync();
			});

			expect(useSheet.getState().step !== null).toBe(isOpen);
		});

		it('does not come back the next time the app opens', async () => {
			const items = createMemoryItems([]);
			const { unmount } = await renderInApp(<Index />, { items });
			await act(async () => {
				await jest.runAllTimersAsync();
			});
			await act(async () => useSheet.getState().close());
			await unmount();

			await renderInApp(<Index />, { items });
			await act(async () => {
				await jest.runAllTimersAsync();
			});

			expect(useSheet.getState().step).toBeNull();
		});

		it('stays closed once closed', async () => {
			await renderInApp(<Index />, { items: createMemoryItems([]) });
			await act(async () => {
				await jest.runAllTimersAsync();
			});

			await act(async () => useSheet.getState().close());
			await act(async () => {
				await jest.runAllTimersAsync();
			});

			expect(useSheet.getState().step).toBeNull();
		});
	});
});
