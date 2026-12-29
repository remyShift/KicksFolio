import { render, screen } from '@testing-library/react-native';

import { WaysToAdd } from './WaysToAdd';

describe('WaysToAdd', () => {
	it('should scroll to every way when large text fills the sheet', async () => {
		await render(
			<WaysToAdd
				onSku={jest.fn()}
				onBarcode={jest.fn()}
				onManually={jest.fn()}
			/>
		);

		const scroll = screen.getByTestId('ways-scroll');
		for (const text of ['Add a sneaker', 'Manually']) {
			expect(scroll).toContainElement(screen.getByText(text));
		}
	});
});
