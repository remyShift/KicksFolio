import { type Currency, type Language, usePreferences } from './preferences';

/** Fixed rates: the values shown are estimates. */
const RATES_FROM_USD: Record<Currency, number> = { USD: 1, EUR: 0.85 };

const SYMBOLS: Record<Currency, string> = { USD: '$', EUR: '€' };

/** Prices are stored in dollars. */
export function formatPrice(
	dollars: number,
	currency: Currency,
	language: Language
) {
	const symbol = SYMBOLS[currency];
	const [units, cents] = (dollars * RATES_FROM_USD[currency])
		.toFixed(2)
		.split('.');
	const inThousands = (separator: string) =>
		units.replace(/\B(?=(\d{3})+$)/g, separator);

	return language === 'fr'
		? `${inThousands('\u202f')},${cents}\u00a0${symbol}`
		: `${symbol}${inThousands(',')}.${cents}`;
}

export function useFormatPrice() {
	const { currency, language } = usePreferences();
	return (dollars: number) => formatPrice(dollars, currency, language);
}
