import { memo } from 'react';

import { View } from 'react-native';
import Toast from 'react-native-toast-message';

import { act, render, screen, within } from '@testing-library/react-native';

import { AppToast } from './AppToast';

const Sheet = memo(function Sheet() {
	return (
		<View testID="sheet">
			<AppToast />
		</View>
	);
});

const App = () => (
	<>
		<View testID="app">
			<AppToast />
		</View>
		<Sheet />
	</>
);

describe('AppToast', () => {
	it('stays on the open sheet when the app behind it renders again', async () => {
		await render(<App />);
		await screen.rerender(<App />);

		await act(async () => Toast.show({ type: 'success', text1: 'Saved' }));

		expect(
			within(screen.getByTestId('sheet')).getByText('Saved')
		).toBeOnTheScreen();
	});
});
