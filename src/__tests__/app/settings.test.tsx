import { Alert } from 'react-native';

import { fireEvent, screen } from '@testing-library/react-native';

import Settings from '@/app/(app)/settings';

import { renderInApp } from '../support/render-in-app';

const VERSION_WITH_CHANGELOG = '1.0.5';
const VERSION_WITHOUT_CHANGELOG = '0.0.0';

let mockAppVersion = VERSION_WITH_CHANGELOG;

jest.mock('expo-constants', () => {
	const actual = jest.requireActual('expo-constants');
	const constants = Object.create(actual.default, {
		expoConfig: { get: () => ({ version: mockAppVersion }) },
	});
	return { ...actual, __esModule: true, default: constants };
});

describe('Settings', () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	it('should render the settings page', async () => {
		await renderInApp(<Settings />);

		const settingsContainer = screen.getByTestId('settings-container');
		expect(settingsContainer).toBeOnTheScreen();
	});

	it('should render the page title', async () => {
		await renderInApp(<Settings />);

		const pageTitle = screen.getByTestId('page-title');
		expect(pageTitle).toBeTruthy();
		expect(pageTitle.props.children).toBe('Settings');
	});

	it('should render the settings content', async () => {
		await renderInApp(<Settings />);

		const settingsContent = screen.getByTestId('settings-content');
		expect(settingsContent).toBeOnTheScreen();
	});

	it('should offer to sign out once, and ask before doing it', async () => {
		const alert = jest.spyOn(Alert, 'alert').mockImplementation();
		await renderInApp(<Settings />);

		await fireEvent.press(screen.getByText('Logout'));

		expect(alert).toHaveBeenCalledWith(
			'Logout',
			'Are you sure you want to logout ?',
			expect.anything()
		);
	});

	it('should render account settings section', async () => {
		await renderInApp(<Settings />);

		const accountSettings = screen.getByText('Account Settings');
		expect(accountSettings).toBeOnTheScreen();
	});

	it('should render app settings section', async () => {
		await renderInApp(<Settings />);

		const appSettings = screen.getByText('App Settings');
		expect(appSettings).toBeOnTheScreen();
	});

	it('should hide the changelog button when the current version has no changelog', async () => {
		mockAppVersion = VERSION_WITHOUT_CHANGELOG;

		await renderInApp(<Settings />);

		expect(
			screen.queryByTestId('drawer-button-changelog-button')
		).toBeNull();
	});

	it('should show the changelog button when the current version has a changelog', async () => {
		mockAppVersion = VERSION_WITH_CHANGELOG;

		await renderInApp(<Settings />);

		expect(
			screen.getByTestId('drawer-button-changelog-button')
		).toBeOnTheScreen();
	});
});
