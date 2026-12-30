import AsyncStorage from '@react-native-async-storage/async-storage';

import { colorScheme } from 'nativewind';
import { create } from 'zustand';

import type { SizeUnit } from '@/kernel/shoe-size';
import i18n from '@/locales/i18n';

export type Language = 'en' | 'fr';
export type Currency = 'USD' | 'EUR';

export type DisplayMode = 'cards' | 'list';
export type Theme = 'light' | 'dark';

export type Preferences = {
	language: Language;
	sizeUnit: SizeUnit;
	currency: Currency;
	/** How my collection, my wishlist and other collections are shown. */
	displayMode: DisplayMode;
	/** The one of the phone is ignored. */
	theme: Theme;
};
type Name = keyof Preferences;

const CHOICES: { [N in Name]: readonly Preferences[N][] } = {
	language: ['en', 'fr'],
	sizeUnit: ['US', 'EU'],
	currency: ['USD', 'EUR'],
	displayMode: ['cards', 'list'],
	theme: ['light', 'dark'],
};

const STORAGE_KEYS: Record<Name, string> = {
	language: 'app_language',
	sizeUnit: 'app_size_unit',
	currency: 'app_currency',
	displayMode: 'app_display_mode',
	theme: 'app_theme',
};

/** How this device shows things. The backend knows nothing of it. */
export const usePreferences = create<Preferences>(() => ({
	language: 'en',
	sizeUnit: 'US',
	currency: 'USD',
	displayMode: 'cards',
	theme: 'light',
}));

/**
 * Applies what was chosen on this device. The first time, the language comes
 * from the device, and the size unit and the currency follow the language.
 */
export async function loadPreferences(deviceLanguage: string) {
	const language =
		(await read('language').catch(() => null)) ??
		toChoice('language', deviceLanguage) ??
		'en';
	const isFrench = language === 'fr';

	const [sizeUnit, currency] = await Promise.all([
		readOrStore('sizeUnit', isFrench ? 'EU' : 'US'),
		readOrStore('currency', isFrench ? 'EUR' : 'USD'),
	]);

	const [displayMode, theme] = await Promise.all([
		readOr('displayMode', 'cards'),
		readOr('theme', 'light'),
	]);

	await i18n.changeLanguage(language);
	colorScheme.set(theme);
	usePreferences.setState({
		language,
		sizeUnit,
		currency,
		displayMode,
		theme,
	});
}

export async function setPreference<N extends Name>(
	name: N,
	value: Preferences[N]
) {
	if (name === 'language') await i18n.changeLanguage(value);
	if (name === 'theme') colorScheme.set(value as Theme);
	usePreferences.setState({ [name]: value });
	await store(name, value);
}

async function readOr<N extends Name>(name: N, fallback: Preferences[N]) {
	return (await read(name).catch(() => null)) ?? fallback;
}

/** Kept once decided, so that a new language does not change them. */
async function readOrStore<N extends Name>(
	name: N,
	initialValue: Preferences[N]
) {
	try {
		const stored = await read(name);
		if (stored) return stored;
	} catch {
		// A choice may be there: it is not replaced.
		return initialValue;
	}
	await store(name, initialValue);
	return initialValue;
}

async function read<N extends Name>(name: N) {
	return toChoice(name, await AsyncStorage.getItem(STORAGE_KEYS[name]));
}

/** A preference that cannot be stored still applies until the app closes. */
async function store<N extends Name>(name: N, value: Preferences[N]) {
	await AsyncStorage.setItem(STORAGE_KEYS[name], value).catch(() => {});
}

function toChoice<N extends Name>(name: N, value: string | null) {
	return CHOICES[name].find((choice) => choice === value);
}
