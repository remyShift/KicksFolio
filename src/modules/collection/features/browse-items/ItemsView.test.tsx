import { Text } from 'react-native';

import {
	act,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react-native';

import { usePreferences } from '@/platform/preferences/preferences';
import { palettes } from '@/ui/theme/tokens';

import type { Item } from '../../domain/item';
import { AIR_MAX, anItem, JORDAN, PEGASUS } from '../../domain/item.fixtures';
import { useDisplayMode } from '../../shared/display-mode';
import { ItemsView } from './ItemsView';

// The setup file replaces them.

const showAs = (mode: 'cards' | 'list') => useDisplayMode.setState({ mode });

const ALL = [JORDAN, PEGASUS, AIR_MAX];

beforeEach(() => {
	usePreferences.setState({ sizeUnit: 'US' });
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
			showAs('cards');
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

		it('shows the picture of a model whole, and fills the card with mine', async () => {
			const url = 'https://images.test/picture.png';
			await setup({
				items: [
					anItem({
						id: 'a',
						details: { reference: { imageUrl: url } },
					}),
					anItem({
						id: 'b',
						photos: [{ id: 'mine', url }],
						details: { reference: { imageUrl: null } },
					}),
				],
			});

			const fits = screen
				.getAllByTestId('card-picture')
				.map(({ props }) => props.contentFit);
			expect(fits).toEqual(['contain', 'cover']);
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
			showAs('list');
		});

		it('opens an item when its row is pressed', async () => {
			const { onOpen } = await setup();

			await fireEvent.press(
				screen.getByRole('button', { name: /Air Max 90/ })
			);

			expect(onOpen).toHaveBeenCalledWith(AIR_MAX, [
				JORDAN,
				AIR_MAX,
				PEGASUS,
			]);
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

		it('shows the choice in use first when the panel opens again', async () => {
			await setup();
			await fireEvent.press(screen.getByText('Filters'));
			const line = () =>
				within(screen.getAllByTestId('filter-choices')[1]);
			const sizes = () =>
				line()
					.getAllByRole('button')
					.map(
						(choice) => within(choice).getByText(/./).props.children
					);
			const [all, ...known] = sizes();
			const last = known.at(-1);
			expect(known.length).toBeGreaterThan(1);

			await fireEvent.press(line().getByText(last));
			expect(sizes()).toEqual([all, ...known]);

			await fireEvent.press(screen.getByText('Filters (1)'));
			await fireEvent.press(screen.getByText('Filters (1)'));
			expect(sizes()).toEqual([all, last, ...known.slice(0, -1)]);
		});

		it('tells how many filters are in use once the panel is closed', async () => {
			await setup();
			await fireEvent.press(screen.getByText('Filters'));
			await fireEvent.press(screen.getByRole('button', { name: 'Nike' }));
			await fireEvent.press(
				screen.getByRole('button', { name: 'STOCKING' })
			);

			await fireEvent.press(screen.getByText('Filters (2)'));
			expect(screen.queryByText('Clear all filters')).toBeNull();
			expect(screen.getByText('Filters (2)')).toBeOnTheScreen();

			await fireEvent.press(screen.getByText('Filters (2)'));
			await fireEvent.press(screen.getByRole('button', { name: 'Nike' }));
			await fireEvent.press(screen.getAllByText('All')[0]);
			expect(screen.getByText('Filters (1)')).toBeOnTheScreen();
		});

		it('keeps each criterion on one line, so that the results stay in sight', async () => {
			await setup();
			await fireEvent.press(screen.getByText('Filters'));

			for (const line of screen.getAllByTestId('filter-choices')) {
				expect(line.props.horizontal).toBe(true);
			}
		});

		it('tells the choices apart from the panel behind them', async () => {
			await setup();
			await fireEvent.press(screen.getByText('Filters'));

			const { className } = screen.getByRole('button', {
				name: 'Nike',
			}).props;

			expect(className).toContain('bg-fill');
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

			await act(() => usePreferences.setState({ sizeUnit: 'EU' }));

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

	it('turns the wheel in the primary color on iOS and on Android', async () => {
		await setup();

		const list = screen.container.queryAll(
			({ props }) => props.refreshControl !== undefined
		)[0];

		expect(list.props.refreshControl.props).toMatchObject({
			tintColor: palettes.light.primary,
			colors: [palettes.light.primary],
			progressBackgroundColor: palettes.light.surface,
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
