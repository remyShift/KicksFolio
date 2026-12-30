import { Dimensions, StyleSheet, Text } from 'react-native';

import { act, render, screen } from '@testing-library/react-native';
import { colorScheme } from 'nativewind';

import { usePreferences } from '@/platform/preferences/preferences';
import { palettes } from '@/ui/theme/tokens';

import { anItem, JORDAN } from '../../domain/item.fixtures';
import { ItemDetails } from './ItemDetails';

describe('ItemDetails', () => {
	afterEach(() => usePreferences.setState({ currency: 'USD' }));

	it('shows what I know about the item', async () => {
		await render(
			<ItemDetails item={JORDAN} action={<Text>Wish it</Text>} />
		);

		for (const text of [
			'Air Jordan 1',
			'JORDAN',
			'8.5 US',
			'STOCKING',
			'$250',
			'9/10',
			'No description',
			'Wish it',
		]) {
			expect(screen.getByText(text)).toBeOnTheScreen();
		}
	});

	it.each([
		['EU', '42 EU'],
		['US', '8.5 US'],
	] as const)('shows the size in %s when I chose it', async (unit, size) => {
		usePreferences.setState({ sizeUnit: unit });
		await render(<ItemDetails item={JORDAN} />);

		expect(screen.getByText(size)).toBeOnTheScreen();
	});

	it('lights the box of a pair that has it, and only then', async () => {
		const boxColor = async (hasOriginalBox: boolean) => {
			const { unmount } = await render(
				<ItemDetails item={anItem({ details: { hasOriginalBox } })} />
			);
			const { color } = StyleSheet.flatten(
				screen.getByTestId('original-box').props.style
			);
			await unmount();
			return color;
		};

		expect(await boxColor(true)).toBe(palettes.light.primary);
		expect(await boxColor(false)).toBe(palettes.light['ink-muted']);
	});

	it('writes what is worn in a color that can be read', async () => {
		await render(<ItemDetails item={anItem({ condition: 5 })} />);

		expect(screen.getByText('WEAR').props.className).toContain(
			'text-ink-muted'
		);
	});

	it('keeps the status on one line, smaller on a narrow phone', async () => {
		await render(<ItemDetails item={anItem({ status: 'stocking' })} />);

		expect(screen.getByText('STOCKING').props).toMatchObject({
			numberOfLines: 1,
			adjustsFontSizeToFit: true,
		});
	});

	it('puts the SKU under the brand when they do not fit on one line', async () => {
		await render(<ItemDetails item={JORDAN} />);

		expect(screen.getByTestId('item-brand').props.className).toContain(
			'flex-wrap'
		);
	});

	it('shows the picture of the model whole, and fills the frame with mine', async () => {
		await render(
			<ItemDetails
				item={anItem({
					photos: [
						{ id: 'side', url: 'https://images.test/side.png' },
					],
					details: {
						reference: {
							imageUrl: 'https://images.test/model.png',
						},
					},
				})}
			/>
		);

		const fits = screen
			.getAllByTestId('photo')
			.map(({ props }) => props.contentFit);
		expect(fits).toEqual(['contain', 'cover']);
	});

	it('shows what I paid, in the chosen currency', async () => {
		usePreferences.setState({ currency: 'EUR' });
		await render(<ItemDetails item={anItem({ pricePaid: 200 })} />);

		expect(screen.getByText('Price paid')).toBeOnTheScreen();
		expect(screen.getByText('€170')).toBeOnTheScreen();
	});

	it('puts the price paid under its label when they do not fit on one line', async () => {
		await render(<ItemDetails item={anItem({ pricePaid: 200 })} />);

		const { className } = screen.getByTestId('price-paid').props;
		expect(className).toContain('flex-wrap');
		expect(className).toContain('gap-x-2');
	});

	it('says nothing of a price it does not have', async () => {
		await render(<ItemDetails item={anItem({ pricePaid: null })} />);

		expect(screen.queryByText('Price paid')).toBeNull();
	});

	it('shows my note, apart from the description of the model', async () => {
		await render(<ItemDetails item={anItem({ note: 'Found in Seoul' })} />);

		expect(screen.getByText('My note')).toBeOnTheScreen();
		expect(screen.getByText('Found in Seoul')).toBeOnTheScreen();
		expect(screen.getByText('No description')).toBeOnTheScreen();
	});

	it('says nothing of a note it does not have', async () => {
		await render(<ItemDetails item={anItem({ note: null })} />);

		expect(screen.queryByText('My note')).toBeNull();
	});

	it('gives the description more room with large text', async () => {
		const { fontScale } = Dimensions.get('window');
		expect(fontScale).toBeGreaterThan(1);

		await render(<ItemDetails item={JORDAN} />);

		expect(
			StyleSheet.flatten(screen.getByTestId('description').props.style)
		).toMatchObject({ height: 150 * fontScale });
	});

	it('keeps the condition inside the screen, its label inside the bar', async () => {
		await render(<ItemDetails item={anItem({ condition: 4 })} />);

		expect(screen.getByTestId('condition-bar').props.className).toContain(
			'w-full'
		);
		expect(screen.getByText('WEAR').props.className).toContain('absolute');
	});

	it('shows the description without its HTML tags', async () => {
		await render(
			<ItemDetails
				item={anItem({
					details: { reference: { description: 'Red<br>Black' } },
				})}
			/>
		);

		expect(screen.getByText('Red\nBlack')).toBeOnTheScreen();
	});

	it('starts from the first photo and the top of the description with another item', async () => {
		const photos = [{ id: 'side', url: 'https://images.test/side.png' }];
		const photo = () => screen.getByLabelText(/Photo 1 of 1/);
		await render(<ItemDetails item={anItem({ id: 'one', photos })} />);
		const first = photo();
		const description = screen.getByText('No description');

		await screen.rerender(
			<ItemDetails item={anItem({ id: 'two', photos })} />
		);

		expect(photo()).not.toBe(first);
		expect(screen.getByText('No description')).not.toBe(description);
	});

	it('marks a women model and a deadstock pair', async () => {
		await render(
			<ItemDetails
				item={anItem({
					condition: 10,
					details: {
						isDeadstock: true,
						reference: {
							model: 'Dunk Low',
							gender: 'women',
							sku: 'dd1503-101',
						},
					},
				})}
			/>
		);

		expect(screen.getByText('Dunk Low - WMNS')).toBeOnTheScreen();
		expect(screen.getByText('DS')).toBeOnTheScreen();
		expect(screen.getByText('| DD1503-101')).toBeOnTheScreen();
	});

	it('shows the scroll bar of the description in dark too', async () => {
		await render(<ItemDetails item={JORDAN} />);

		const indicatorStyle = () =>
			screen.container.queryAll(({ props }) => props.indicatorStyle)[0]
				.props.indicatorStyle;
		expect(indicatorStyle()).toBe('black');

		await act(() => colorScheme.set('dark'));

		expect(indicatorStyle()).toBe('white');
		await act(() => colorScheme.set('light'));
	});

	it('says what is missing', async () => {
		await render(
			<ItemDetails
				item={anItem({ details: { size: { EU: 0, US: 0 } } })}
			/>
		);

		expect(screen.getByText('No picture')).toBeOnTheScreen();
		expect(screen.getByText('Unknown brand')).toBeOnTheScreen();
		// The size and the value.
		expect(screen.getAllByText('N/A')).toHaveLength(2);
	});
});
