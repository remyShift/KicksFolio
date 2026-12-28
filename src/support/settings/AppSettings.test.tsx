import { Alert, Linking } from 'react-native';
import Toast from 'react-native-toast-message';

import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react-native';

import { fillAndBlurInput } from '@/__tests__/setup';
import { usePreferences } from '@/platform/preferences/preferences';

import AppSettings from './AppSettings';

// The setup file replaces it.
jest.unmock('@/hooks/ui/useToast');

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
const send = () => fireEvent(screen.getByText('Send'), 'touchEnd');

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
		beforeEach(async () => {
			await render(<AppSettings username="collector" />);
			await press('report-bug');
		});

		it('prepares an email with the text and the device', async () => {
			await fill('title', 'Photos upside down');
			await fill('description', 'It happens after a rotation & a crop.');
			await send();

			await waitFor(() =>
				expect(screen.queryByText('Report a Bug')).toBeNull()
			);
			expect(draft()).toEqual({
				to: 'contact@kicksfolio.com',
				subject: '[Bug] Photos upside down',
				body: 'It happens after a rotation & a crop.\n\niPhone 17, iOS 26.0\nKicksFolio 1.1.0 (42)',
			});
		});

		it('says what is missing', async () => {
			await fill('title', 'Bug');
			await send();

			expect(
				await screen.findByText('Title must be at least 5 characters.')
			).toBeOnTheScreen();
			expect(openUrl).not.toHaveBeenCalled();
		});

		it('keeps the text and gives the address when no mail app opens', async () => {
			openUrl.mockRejectedValue(new Error('no mail app'));
			await fill('title', 'Photos upside down');
			await fill('description', 'It happens after a rotation.');
			await send();

			expect(
				await screen.findByText(/contact@kicksfolio\.com/)
			).toBeOnTheScreen();
			expect(screen.getByTestId('bug-title-input').props.value).toBe(
				'Photos upside down'
			);
		});

		it('asks before it throws a text away, and only then', async () => {
			const alert = jest.spyOn(Alert, 'alert').mockImplementation();
			await fill('title', 'Photos upside down');
			await fireEvent.press(screen.getByTestId('back-button'));
			expect(alert).toHaveBeenCalled();
			expect(screen.getByText('Report a Bug')).toBeOnTheScreen();

			await fill('title', '');
			await fireEvent.press(screen.getByTestId('back-button'));
			expect(alert).toHaveBeenCalledTimes(1);
			expect(screen.queryByText('Report a Bug')).toBeNull();
		});
	});
});
