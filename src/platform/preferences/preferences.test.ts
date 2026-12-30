import AsyncStorage from '@react-native-async-storage/async-storage';

import { colorScheme } from 'nativewind';

import i18n from '@/locales/i18n';

import { loadPreferences, setPreference, usePreferences } from './preferences';

describe('preferences', () => {
	afterEach(async () => {
		await i18n.changeLanguage('en');
		colorScheme.set('light');
	});

	it.each([
		[
			'fr',
			{
				language: 'fr',
				sizeUnit: 'EU',
				currency: 'EUR',
				displayMode: 'cards',
				theme: 'light',
			},
		],
		[
			'en',
			{
				language: 'en',
				sizeUnit: 'US',
				currency: 'USD',
				displayMode: 'cards',
				theme: 'light',
			},
		],
		[
			'ko',
			{
				language: 'en',
				sizeUnit: 'US',
				currency: 'USD',
				displayMode: 'cards',
				theme: 'light',
			},
		],
	])(
		'starts from the language of the device: %s',
		async (device, expected) => {
			await loadPreferences(device);

			expect(usePreferences.getState()).toEqual(expected);
			expect(i18n.language).toBe(expected.language);
		}
	);

	it('finds what was chosen on this device', async () => {
		await setPreference('language', 'fr');
		await setPreference('sizeUnit', 'US');
		await setPreference('currency', 'USD');
		usePreferences.setState({
			language: 'en',
			sizeUnit: 'EU',
			currency: 'EUR',
		});

		await loadPreferences('en');

		expect(usePreferences.getState()).toEqual({
			language: 'fr',
			sizeUnit: 'US',
			currency: 'USD',
			displayMode: 'cards',
			theme: 'light',
		});
	});

	it('reads what the previous versions stored', async () => {
		await AsyncStorage.setItem('app_language', 'fr');
		await AsyncStorage.setItem('app_size_unit', 'US');
		await AsyncStorage.setItem('app_currency', 'USD');

		await loadPreferences('en');

		expect(usePreferences.getState()).toEqual({
			language: 'fr',
			sizeUnit: 'US',
			currency: 'USD',
			displayMode: 'cards',
			theme: 'light',
		});
	});

	it('changes the language of the texts at once', async () => {
		await setPreference('language', 'fr');

		expect(i18n.language).toBe('fr');
		expect(usePreferences.getState().language).toBe('fr');
	});

	it('keeps the unit and the currency when the language changes', async () => {
		await loadPreferences('fr');
		await setPreference('language', 'en');

		await loadPreferences('fr');

		expect(usePreferences.getState()).toEqual({
			language: 'en',
			sizeUnit: 'EU',
			currency: 'EUR',
			displayMode: 'cards',
			theme: 'light',
		});
	});

	it('finds the collection as it was left, as a list', async () => {
		await setPreference('displayMode', 'list');
		usePreferences.setState({ displayMode: 'cards' });

		await loadPreferences('fr');

		expect(usePreferences.getState().displayMode).toBe('list');
	});

	it('starts in light, even on a phone in dark', async () => {
		colorScheme.set('dark');

		await loadPreferences('fr');

		expect(colorScheme.get()).toBe('light');
	});

	it('shows the chosen theme at once, and again at the next start', async () => {
		await setPreference('theme', 'dark');
		expect(colorScheme.get()).toBe('dark');

		usePreferences.setState({ theme: 'light' });
		colorScheme.set('light');
		await loadPreferences('fr');

		expect(usePreferences.getState().theme).toBe('dark');
		expect(colorScheme.get()).toBe('dark');
	});

	it('ignores a stored value that does not exist', async () => {
		await AsyncStorage.setItem('app_currency', 'KRW');

		await loadPreferences('fr');

		expect(usePreferences.getState().currency).toBe('EUR');
	});

	it('keeps a choice that cannot be read this time', async () => {
		await setPreference('sizeUnit', 'US');
		jest.spyOn(AsyncStorage, 'getItem')
			.mockRejectedValueOnce(new Error('busy'))
			.mockRejectedValueOnce(new Error('busy'));

		await loadPreferences('fr');
		expect(usePreferences.getState().sizeUnit).toBe('EU');

		await loadPreferences('fr');
		expect(usePreferences.getState().sizeUnit).toBe('US');
	});

	it('still works when the storage fails', async () => {
		const { getItem, setItem } = jest.mocked(AsyncStorage);
		// Once per preference: `mockRejectedValue` would last after the test.
		for (let count = 0; count < 3; count++) {
			getItem.mockRejectedValueOnce(new Error('disk'));
			setItem.mockRejectedValueOnce(new Error('disk'));
		}

		await loadPreferences('fr');
		await setPreference('sizeUnit', 'US');

		expect(usePreferences.getState()).toEqual({
			language: 'fr',
			sizeUnit: 'US',
			currency: 'EUR',
			displayMode: 'cards',
			theme: 'light',
		});
	});
});
