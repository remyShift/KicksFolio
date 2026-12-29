import { StyleSheet } from 'react-native';

import { act, fireEvent, screen } from '@testing-library/react-native';

import { renderInApp } from '@/__tests__/support/render-in-app';

import WelcomeScreen from './WelcomeScreen';

const giveRoom = (height: number) =>
	fireEvent(screen.getByTestId('welcome-pictures'), 'layout', {
		nativeEvent: { layout: { x: 0, y: 0, width: 375, height } },
	});

const rows = () => screen.queryAllByTestId('welcome-picture-row');

describe('WelcomeScreen', () => {
	it.each([
		['a tall phone', 400, 3],
		['exactly three rows', 282, 3],
		['a pixel less than three rows', 281, 2],
		['an iPhone SE', 130, 1],
		['a phone with no room left', 40, 0],
	])('should show the pictures that fit on %s', async (_, height, count) => {
		await renderInApp(<WelcomeScreen />);

		await act(() => giveRoom(height));

		expect(rows()).toHaveLength(count);
	});

	it('should leave the pictures out of the height, which can then shrink', async () => {
		await renderInApp(<WelcomeScreen />);
		await act(() => giveRoom(400));

		const flow = screen.getByTestId('welcome-picture-rows');
		expect(StyleSheet.flatten(flow.props.style)).toMatchObject({
			position: 'absolute',
		});
	});

	it('should give the sign up and sign in buttons without waiting for the pictures', async () => {
		await renderInApp(<WelcomeScreen />);

		expect(screen.getByText('Sign Up')).toBeOnTheScreen();
		expect(screen.getByText('Login')).toBeOnTheScreen();
		expect(rows()).toHaveLength(0);
	});

	it('should scroll when large text leaves no room for the buttons', async () => {
		await renderInApp(<WelcomeScreen />);

		expect(screen.getByTestId('welcome-scroll')).toContainElement(
			screen.getByText('Sign Up')
		);
	});

	it.each(['Sign Up', 'Login'])(
		'should keep the email within reach on a small phone after %s',
		async (button) => {
			await renderInApp(<WelcomeScreen />);

			await fireEvent(screen.getByText(button), 'touchEnd');

			expect(screen.getByTestId('sheet-scroll')).toContainElement(
				screen.getByText('Continue with Email')
			);
		}
	);
});
