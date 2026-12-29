import { Dimensions, StyleSheet, Text } from 'react-native';

import { act, render, screen } from '@testing-library/react-native';
import { colorScheme } from 'nativewind';

import { KAYANO, SAMBA } from '../../infra/wish-repository.contract';
import { WishDetails } from './WishDetails';

const details = (reference: typeof SAMBA) => (
	<WishDetails
		wish={{ reference, addedAt: '2026-01-01T00:00:00Z' }}
		action={<Text>Wish it</Text>}
	/>
);
const show = (reference: typeof SAMBA) => render(details(reference));

describe('WishDetails', () => {
	it('shows the reference', async () => {
		await show(SAMBA);

		for (const text of [
			'Samba OG',
			'ADIDAS',
			'| B75806',
			'White and black',
			'Wish it',
		]) {
			expect(screen.getByText(text)).toBeOnTheScreen();
		}
	});

	it('shows the picture of the model whole', async () => {
		await show(SAMBA);

		expect(screen.getByTestId('photo').props.contentFit).toBe('contain');
	});

	it('gives the description more room with large text', async () => {
		const { fontScale } = Dimensions.get('window');
		expect(fontScale).toBeGreaterThan(1);

		await show(SAMBA);

		expect(
			StyleSheet.flatten(screen.getByTestId('description').props.style)
		).toMatchObject({
			minHeight: 100 * fontScale,
			maxHeight: 250 * fontScale,
		});
	});

	it('shows the description without its HTML tags', async () => {
		await show({ ...SAMBA, description: '<p>White<br/>Black<BR></p>' });

		expect(screen.getByText('White\nBlack')).toBeOnTheScreen();
	});

	it('starts from the top of the description with another wish', async () => {
		const { rerender } = await show(SAMBA);
		const description = screen.getByText('White and black');

		await rerender(details({ ...SAMBA, id: 'another' }));

		expect(screen.getByText('White and black')).not.toBe(description);
	});

	it('shows the scroll bar of the description in dark too', async () => {
		await show(SAMBA);

		const indicatorStyle = () =>
			screen.container.queryAll(({ props }) => props.indicatorStyle)[0]
				.props.indicatorStyle;
		expect(indicatorStyle()).toBe('black');

		await act(() => colorScheme.set('dark'));

		expect(indicatorStyle()).toBe('white');
		await act(() => colorScheme.set('light'));
	});

	it('says what is missing', async () => {
		await show({ ...KAYANO, brand: null });

		for (const text of [
			'Gel-Kayano 14 - WMNS',
			'Unknown brand',
			'No picture',
			'No description',
		]) {
			expect(screen.getByText(text)).toBeOnTheScreen();
		}
	});

	it('scrolls down to the description when large text fills the sheet', async () => {
		await show(SAMBA);

		expect(screen.getByTestId('wish-scroll')).toContainElement(
			screen.getByText('White and black')
		);
	});

	it('puts the SKU under the brand when they do not fit on one line', async () => {
		await show(SAMBA);

		expect(screen.getByTestId('wish-brand').props.className).toContain(
			'flex-wrap'
		);
	});
});
