import AsyncStorage from '@react-native-async-storage/async-storage';

import { create } from 'zustand';

import type { SizeUnit } from '@/kernel/shoe-size';
import i18n from '@/locales/i18n';

export type Language = 'en' | 'fr';
export type Currency = 'USD' | 'EUR';

export type Preferences = {
	language: Language;
	sizeUnit: SizeUnit;
	currency: Currency;
};
type Name = keyof Preferences;

const CHOICES: { [N in Name]: readonly Preferences[N][] } = {
	language: ['en', 'fr'],
	sizeUnit: ['US', 'EU'],
	currency: ['USD', 'EUR'],
};

const STORAGE_KEYS: Record<Name, string> = {
	language: 'app_language',
	sizeUnit: 'app_size_unit',
	currency: 'app_currency',
};

/** How this device shows things. The backend knows nothing of it. */
export const usePreferences = create<Preferences>(() => ({
	language: 'en',
	sizeUnit: 'US',
	currency: 'USD',
}));

/**
 * Applies what was chosen on this device. The first time, the language comes
 * from the device, and the size unit and the currency follow the language.
 */
export async function loadPreferences(deviceLanguage: string) {
	const language =
		(await read('language')) ??
		toChoice('language', deviceLanguage) ??
		'en';
	const isFrench = language === 'fr';

	const [sizeUnit, currency] = await Promise.all([
		readOrStore('sizeUnit', isFrench ? 'EU' : 'US'),
		readOrStore('currency', isFrench ? 'EUR' : 'USD'),
	]);

	await i18n.changeLanguage(language);
	usePreferences.setState({ language, sizeUnit, currency });
}

export async function setPreference<N extends Name>(
	name: N,
	value: Preferences[N]
) {
	if (name === 'language') await i18n.changeLanguage(value);
	usePreferences.setState({ [name]: value });
	await store(name, value);
}

/** Kept once decided, so that a new language does not change them. */
async function readOrStore<N extends Name>(
	name: N,
	initialValue: Preferences[N]
) {
	const stored = await read(name);
	if (stored) return stored;
	await store(name, initialValue);
	return initialValue;
}

/** Nothing when it cannot be read: the app opens as on a new device. */
async function read<N extends Name>(name: N) {
	const value = await AsyncStorage.getItem(STORAGE_KEYS[name]).catch(
		() => null
	);
	return toChoice(name, value);
}

/** A preference that cannot be stored still applies until the app closes. */
async function store<N extends Name>(name: N, value: Preferences[N]) {
	await AsyncStorage.setItem(STORAGE_KEYS[name], value).catch(() => {});
}

function toChoice<N extends Name>(name: N, value: string | null) {
	return CHOICES[name].find((choice) => choice === value);
}
