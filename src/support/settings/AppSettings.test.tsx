import { Alert, Linking } from 'react-native';
import Toast from 'react-native-toast-message';

import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react-native';
import { colorScheme } from 'nativewind';

import { fillAndBlurInput } from '@/__tests__/setup';
import i18n from '@/locales/i18n';
import { usePreferences } from '@/platform/preferences/preferences';

import { OpenIssueProvider } from '../bug-report/open-issue';
import AppSettings from './AppSettings';

jest.mock('expo-application', () => ({
	nativeApplicationVersion: '1.1.0',
	nativeBuildVersion: '42',
}));
jest.mock('expo-device', () => ({
	modelName: 'iPhone 17',
	osName: 'iOS',
	osVersion: '26.0',
}));

const press = (item: string) =>
	fireEvent.press(screen.getByTestId(`drawer-button-${item}`));
const toggle = (name: string, value: string) =>
	fireEvent.press(within(screen.getByTestId(name)).getByText(value));
const fill = (field: string, text: string) =>
	fillAndBlurInput(screen.getByTestId(`bug-${field}-input`), text);
const send = () => fireEvent.press(screen.getByText('Send'));

/** What the mail app opens on. */
function draft() {
	const url = new URL(jest.mocked(Linking.openURL).mock.calls[0][0]);
	return {
		to: url.pathname,
		subject: url.searchParams.get('subject'),
		body: url.searchParams.get('body'),
	};
}

describe('AppSettings', () => {
	let showToast: jest.SpyInstance;
	let openUrl: jest.SpyInstance;

	beforeEach(() => {
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
		openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
	});

	afterEach(() => i18n.changeLanguage('en'));

	it.each([
		['size-unit-toggle', 'EU', { sizeUnit: 'EU' }],
		['currency-toggle', 'EUR', { currency: 'EUR' }],
	])('changes a preference with %s', async (name, value, expected) => {
		await render(<AppSettings />);

		await toggle(name, value);

		expect(usePreferences.getState()).toMatchObject(expected);
		await waitFor(() =>
			expect(showToast).toHaveBeenCalledWith(
				expect.objectContaining({ type: 'success' })
			)
		);
	});

	it('goes to the dark theme, and back', async () => {
		await render(<AppSettings />);
		const button = () =>
			within(screen.getByTestId('theme-toggle')).getByRole('button');

		await fireEvent.press(button());
		expect(button()).toHaveAccessibilityValue({ text: 'Dark' });
		expect(colorScheme.get()).toBe('dark');
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({ text1: 'Theme changed.' })
		);

		await fireEvent.press(button());
		expect(button()).toHaveAccessibilityValue({ text: 'Light' });
		expect(colorScheme.get()).toBe('light');
	});

	it('names the theme switch and its value in the language of the app', async () => {
		await i18n.changeLanguage('fr');
		await render(<AppSettings />);

		expect(
			screen.getByRole('button', { name: 'Thème' })
		).toHaveAccessibilityValue({ text: 'Clair' });
	});

	it('confirms a new language in that language', async () => {
		await render(<AppSettings />);

		await toggle('language-toggle', 'FR');

		await waitFor(() =>
			expect(showToast).toHaveBeenCalledWith(
				expect.objectContaining({ text1: 'Langue modifiée.' })
			)
		);
	});

	it('writes to the support with the username', async () => {
		await render(<AppSettings username="collector" />);

		await press('contact-support');

		expect(draft()).toMatchObject({
			to: 'contact@kicksfolio.com',
			subject: 'collector - contact',
		});
	});

	it('gives the address when no mail app opens', async () => {
		openUrl.mockRejectedValue(new Error('no mail app'));
		const alert = jest.spyOn(Alert, 'alert').mockImplementation();
		await render(<AppSettings />);

		await press('contact-support');

		await waitFor(() =>
			expect(alert).toHaveBeenCalledWith(
				'Contact Us',
				expect.stringContaining('contact@kicksfolio.com')
			)
		);
	});

	describe('the bug report', () => {
		const openIssue = jest.fn();

		beforeEach(async () => {
			openIssue.mockReset().mockResolvedValue(undefined);
			await render(
				<OpenIssueProvider value={openIssue}>
					<AppSettings username="collector" />
				</OpenIssueProvider>
			);
			await press('report-bug');
			await fill('title', 'Photos upside down');
			await fill('description', 'It happens after a rotation & a crop.');
		});

		const isClosed = () =>
			waitFor(() =>
				expect(screen.queryByText('Report a Bug')).toBeNull()
			);

		it('says that it is public, and never names the account', async () => {
			expect(screen.getByText(/will be public/)).toBeOnTheScreen();
			await send();
			await isClosed();

			expect(openIssue).toHaveBeenCalledWith({
				title: 'Photos upside down',
				description: 'It happens after a rotation & a crop.',
				device: 'iPhone 17, iOS 26.0\nKicksFolio 1.1.0 (42)',
			});
			expect(draft()).toEqual({
				to: 'contact@kicksfolio.com',
				subject: '[Bug] Photos upside down',
				body: 'It happens after a rotation & a crop.\n\niPhone 17, iOS 26.0\nKicksFolio 1.1.0 (42)',
			});
		});

		it('is done with the issue alone when no mail app opens', async () => {
			openUrl.mockRejectedValue(new Error('no mail app'));
			await send();
			await isClosed();
			expect(openIssue).toHaveBeenCalledTimes(1);
		});

		it('is done with the email alone when the issue fails', async () => {
			openIssue.mockRejectedValue(new Error('no network'));
			await send();
			await isClosed();
			expect(openUrl).toHaveBeenCalledTimes(1);
		});

		it('prepares the email without waiting for the issue', async () => {
			openIssue.mockReturnValue(new Promise(() => {}));
			await send();
			await isClosed();
			expect(openUrl).toHaveBeenCalledTimes(1);
		});

		it('keeps the text when both fail', async () => {
			openIssue.mockRejectedValue(new Error('no network'));
			openUrl.mockRejectedValue(new Error('no mail app'));
			await send();

			expect(
				await screen.findByText(/contact@kicksfolio\.com/)
			).toBeOnTheScreen();
			expect(screen.getByTestId('bug-title-input').props.value).toBe(
				'Photos upside down'
			);
		});

		it('says what is missing', async () => {
			await fill('title', 'Bug');
			await send();

			expect(
				await screen.findByText('Title must be at least 5 characters.')
			).toBeOnTheScreen();
			expect(openIssue).not.toHaveBeenCalled();
			expect(openUrl).not.toHaveBeenCalled();
		});

		it('asks before it throws a text away, and only then', async () => {
			const alert = jest.spyOn(Alert, 'alert').mockImplementation();
			await fireEvent.press(screen.getByTestId('back-button'));
			expect(alert).toHaveBeenCalled();
			expect(screen.getByText('Report a Bug')).toBeOnTheScreen();

			await fill('title', '');
			await fill('description', '');
			await fireEvent.press(screen.getByTestId('back-button'));
			expect(alert).toHaveBeenCalledTimes(1);
			expect(screen.queryByText('Report a Bug')).toBeNull();
		});
	});
});
