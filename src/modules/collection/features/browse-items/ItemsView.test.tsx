import { Text } from 'react-native';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useSizeUnitStore } from '@/store/useSizeUnitStore';
import {
	useViewDisplayStateStore,
	ViewDisplayState,
} from '@/store/useViewDisplayStateStore';

import type { Item } from '../../domain/item';
import { AIR_MAX, JORDAN, PEGASUS } from '../../domain/item.fixtures';
import { ItemsView } from './ItemsView';

// The setup file replaces them.
jest.unmock('@/store/useSizeUnitStore');
jest.unmock('@/store/useViewDisplayStateStore');

const showAs = (viewDisplayState: ViewDisplayState) =>
	useViewDisplayStateStore.setState({ viewDisplayState });

const ALL = [JORDAN, PEGASUS, AIR_MAX];

beforeEach(() => {
	useSizeUnitStore.setState({ currentUnit: 'US' });
});

async function setup(props: Partial<Parameters<typeof ItemsView>[0]> = {}) {
	const onOpen = jest.fn();
	const onRemove = jest.fn();
	const header = jest.fn(() => <Text>Header</Text>);

	await render(
		<ItemsView
			items={ALL}
			renderHeader={header}
			refreshing={false}
			onRefresh={jest.fn()}
			onOpen={onOpen}
			onRemove={onRemove}
			{...props}
		/>
	);
	return { onOpen, onRemove, header };
}

const models = () =>
	screen
		.getAllByText(/^(Air Jordan 1|Air Max 90|Pegasus 40)$/)
		.map((model) => model.props.children);

describe('ItemsView', () => {
	describe('as cards', () => {
		beforeEach(() => {
			showAs(ViewDisplayState.Card);
		});

		it('groups the items by brand, with their size', async () => {
			await setup();

			expect(models()).toEqual([
				'Air Jordan 1',
				'Air Max 90',
				'Pegasus 40',
			]);
			// The title and its shadow.
			expect(screen.getAllByText('NIKE')).toHaveLength(2);
			expect(screen.getByText('9.5 US')).toBeOnTheScreen();
		});

		it('opens an item, along with everything on screen', async () => {
			const { onOpen } = await setup();

			await fireEvent.press(screen.getByText('Air Max 90'));

			expect(onOpen).toHaveBeenCalledWith(AIR_MAX, [
				JORDAN,
				AIR_MAX,
				PEGASUS,
			]);
		});
	});

	describe('as a list', () => {
		beforeEach(() => {
			showAs(ViewDisplayState.List);
		});

		it('sorts, and reverses on a second press', async () => {
			await setup();

			await fireEvent.press(screen.getByText('Size'));
			expect(models()).toEqual([
				'Air Jordan 1',
				'Air Max 90',
				'Pegasus 40',
			]);

			await fireEvent.press(screen.getByText('Size'));
			expect(models()).toEqual([
				'Pegasus 40',
				'Air Max 90',
				'Air Jordan 1',
			]);
		});

		it('filters, tells the header, then clears', async () => {
			const { header } = await setup();
			await fireEvent.press(screen.getByText('Filters'));

			await fireEvent.press(screen.getByRole('button', { name: 'Nike' }));

			expect(models()).toEqual(['Air Max 90', 'Pegasus 40']);
			expect(screen.getByText('2 sneakers')).toBeOnTheScreen();
			expect(header).toHaveBeenLastCalledWith({
				filters: { brand: 'Nike' },
				count: 2,
			});

			await fireEvent.press(screen.getByText('Clear all filters'));

			expect(models()).toHaveLength(3);
		});

		it('drops the size filter when the unit changes', async () => {
			await setup();
			await fireEvent.press(screen.getByText('Filters'));
			await fireEvent.press(screen.getByRole('button', { name: 'Nike' }));
			await fireEvent.press(
				screen.getByRole('button', {
					name: `${AIR_MAX.details.size.US}`,
				})
			);
			expect(models()).toEqual(['Air Max 90']);

			await act(() => useSizeUnitStore.setState({ currentUnit: 'EU' }));

			expect(models()).toEqual(['Air Max 90', 'Pegasus 40']);
		});

		it('keeps the controls when no item matches', async () => {
			await setup({ items: [JORDAN, AIR_MAX] });
			await fireEvent.press(screen.getByText('Filters'));

			await fireEvent.press(screen.getByRole('button', { name: 'Nike' }));
			await fireEvent.press(screen.getByRole('button', { name: '9/10' }));

			expect(screen.queryByText('No sneakers yet !')).toBeNull();
			expect(screen.getByText('Clear all filters')).toBeOnTheScreen();
		});

		it('removes an item', async () => {
			const { onRemove } = await setup();

			await fireEvent.press(screen.getAllByText('Delete')[1]);

			expect(onRemove).toHaveBeenCalledWith(AIR_MAX);
		});

		it("has no delete button on someone else's items", async () => {
			await setup({ onRemove: undefined });

			expect(screen.queryByText('Delete')).toBeNull();
			expect(screen.getAllByText('View')).toHaveLength(3);
		});
	});

	it.each<[string, Item[] | undefined, boolean, string | null]>([
		['loading', undefined, false, null],
		['empty', [], false, 'No sneakers yet !'],
		['failed', undefined, true, 'Your collection could not be loaded'],
	])('keeps the header while %s', async (_, items, hasFailed, message) => {
		await setup({ items, hasFailed });

		expect(screen.getByText('Header')).toBeOnTheScreen();
		for (const text of [
			'No sneakers yet !',
			'Your collection could not be loaded',
		]) {
			expect(screen.queryAllByText(text)).toHaveLength(
				text === message ? 1 : 0
			);
		}
	});
});
