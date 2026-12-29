import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppText } from './AppText';
import { Card } from './Card';

describe('Card', () => {
	it('shows what it holds and can be pressed', async () => {
		const onPress = jest.fn();
		await render(
			<Card onPress={onPress} testID="card">
				<AppText>Jordan 1</AppText>
			</Card>
		);

		await fireEvent.press(screen.getByText('Jordan 1'));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it('is a surface of the theme, laid out by its owner', async () => {
		await render(
			<Card onPress={jest.fn()} className="p-3 w-80" testID="card">
				<AppText>Jordan 1</AppText>
			</Card>
		);

		expect(screen.getByTestId('card').props.className).toBe(
			'bg-surface rounded-md p-3 w-80'
		);
	});
});
