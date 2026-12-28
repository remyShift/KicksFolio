import { Text } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { KAYANO, SAMBA } from '../../infra/wish-repository.contract';
import { WishDetails } from './WishDetails';

const show = (reference: typeof SAMBA) =>
	render(
		<WishDetails
			wish={{ reference, addedAt: '2026-01-01T00:00:00Z' }}
			action={<Text>Wish it</Text>}
		/>
	);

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

	it('shows the description without its HTML tags', async () => {
		await show({ ...SAMBA, description: '<p>White<br/>Black<BR></p>' });

		expect(screen.getByText('White\nBlack')).toBeOnTheScreen();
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
});
