import { fireEvent, render, screen } from '@testing-library/react-native';

import { TabAddButton } from './TabAddButton';

describe('TabAddButton', () => {
	it('is pressed, and leaves its name to the tab around it', async () => {
		const onPress = jest.fn();
		await render(<TabAddButton onPress={onPress} />);
		const button = screen.getByTestId('tab-add-button');

		await fireEvent.press(button);

		expect(onPress).toHaveBeenCalledTimes(1);
		expect(button.props).toMatchObject({
			accessible: false,
			focusable: false,
		});
	});
});
