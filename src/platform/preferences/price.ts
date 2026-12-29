import { type Currency, type Language, usePreferences } from './preferences';

/** Fixed rates: the values shown are estimates. */
const RATES_FROM_USD: Record<Currency, number> = { USD: 1, EUR: 0.85 };

const SYMBOLS: Record<Currency, string> = { USD: '$', EUR: '€' };

/** Rounded: the decimals of a converted price mean nothing. */
export const amountIn = (currency: Currency, dollars: number) =>
	Math.round(dollars * RATES_FROM_USD[currency]);

/** To store what was typed, to the cent, so that it shows the same again. */
export const toDollars = (amount: number, currency: Currency) =>
	Math.round((amount / RATES_FROM_USD[currency]) * 100) / 100;

/** Prices are stored in dollars. */
export function formatPrice(
	dollars: number,
	currency: Currency,
	language: Language
) {
	const symbol = SYMBOLS[currency];
	const inThousands = (separator: string) =>
		`${amountIn(currency, dollars)}`.replace(/\B(?=(\d{3})+$)/g, separator);

	return language === 'fr'
		? `${inThousands('\u202f')}\u00a0${symbol}`
		: `${symbol}${inThousands(',')}`;
}

export function useFormatPrice() {
	const { currency, language } = usePreferences();
	return (dollars: number) => formatPrice(dollars, currency, language);
}
