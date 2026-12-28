import { type Currency, usePreferences } from './preferences';

/** Fixed rates: the values shown are estimates. */
const RATES_FROM_USD: Record<Currency, number> = { USD: 1, EUR: 0.85 };

/** Prices are stored in dollars. */
export function formatPrice(dollars: number, currency: Currency) {
	const amount = (dollars * RATES_FROM_USD[currency]).toFixed(2);
	return currency === 'EUR' ? `${amount}€` : `$${amount}`;
}

export function useFormatPrice() {
	const currency = usePreferences((preferences) => preferences.currency);
	return (dollars: number) => formatPrice(dollars, currency);
}
