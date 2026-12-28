import { render, screen } from '@testing-library/react-native';

import Settings from '@/app/(app)/settings';
import { getCurrentVersionChangelog } from '@/config/changelogs';

jest.mock('@/config/changelogs', () => ({
	getCurrentVersionChangelog: jest.fn(),
}));

const mockGetCurrentVersionChangelog = jest.mocked(getCurrentVersionChangelog);

describe('Settings', () => {
	beforeEach(() => {
		jest.clearAllMocks();
		mockGetCurrentVersionChangelog.mockReturnValue(undefined);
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
		await render(<Settings />);

		expect(
			screen.queryByTestId('drawer-button-changelog-button')
		).toBeNull();
	});

	it('should show the changelog button when the current version has a changelog', async () => {
		mockGetCurrentVersionChangelog.mockReturnValue({
			version: '1.1.0',
			slides: [
				{ id: '1', titleKey: 'title', descriptionKey: 'description' },
			],
		});

		await render(<Settings />);

		expect(
			screen.getByTestId('drawer-button-changelog-button')
		).toBeOnTheScreen();
	});
});
