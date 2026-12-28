import { render, screen } from '@testing-library/react-native';

import Settings from '@/app/(app)/settings';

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
		await render(<Settings />);

		const settingsContainer = screen.getByTestId('settings-container');
		expect(settingsContainer).toBeOnTheScreen();
	});

	it('should render the page title', async () => {
		await render(<Settings />);

		const pageTitle = screen.getByTestId('page-title');
		expect(pageTitle).toBeTruthy();
		expect(pageTitle.props.children).toBe('Settings');
	});

	it('should render the settings content', async () => {
		await render(<Settings />);

		const settingsContent = screen.getByTestId('settings-content');
		expect(settingsContent).toBeOnTheScreen();
	});

	it('should render account settings section', async () => {
		await render(<Settings />);

		const accountSettings = screen.getByText('Account Settings');
		expect(accountSettings).toBeOnTheScreen();
	});

	it('should render app settings section', async () => {
		await render(<Settings />);

		const appSettings = screen.getByText('App Settings');
		expect(appSettings).toBeOnTheScreen();
	});

	it('should hide the changelog button when the current version has no changelog', async () => {
		mockAppVersion = VERSION_WITHOUT_CHANGELOG;

		await render(<Settings />);

		expect(
			screen.queryByTestId('drawer-button-changelog-button')
		).toBeNull();
	});

	it('should show the changelog button when the current version has a changelog', async () => {
		mockAppVersion = VERSION_WITH_CHANGELOG;

		await render(<Settings />);

		expect(
			screen.getByTestId('drawer-button-changelog-button')
		).toBeOnTheScreen();
	});
});
