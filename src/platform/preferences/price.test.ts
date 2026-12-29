import { act, renderHook } from '@testing-library/react-native';

import { setPreference } from './preferences';
import { amountIn, formatPrice, toDollars, useFormatPrice } from './price';

describe('formatPrice', () => {
	it.each([
		[100, 'USD', 'en', '$100'],
		[99.99, 'USD', 'en', '$100'],
		[0, 'USD', 'en', '$0'],
		[1234567.4, 'USD', 'en', '$1,234,567'],
		[50.5, 'EUR', 'en', '€43'],
		// The spaces do not break, so that the amount stays in one piece.
		[1040, 'EUR', 'fr', '884\u00a0€'],
		[1234567.4, 'USD', 'fr', '1\u202f234\u202f567\u00a0$'],
	] as const)(
		'shows %d dollars in %s and in %s as %s',
		(dollars, currency, language, shown) => {
			expect(formatPrice(dollars, currency, language)).toBe(shown);
		}
	);
});

describe('toDollars', () => {
	it.each([
		[150, 'USD', 150],
		[150, 'EUR', 176.47],
	] as const)('turns %d %s into %d dollars', (amount, currency, dollars) => {
		expect(toDollars(amount, currency)).toBe(dollars);
	});

	it('gives back what was typed once shown', () => {
		for (let typed = 1; typed <= 2000; typed++) {
			expect(amountIn('EUR', toDollars(typed, 'EUR'))).toBe(typed);
		}
	});
});

describe('useFormatPrice', () => {
	it('follows the chosen currency and language', async () => {
		const { result } = await renderHook(() => useFormatPrice());
		expect(result.current(100)).toBe('$100');

		await act(() => setPreference('currency', 'EUR'));

		expect(result.current(100)).toBe('€85');

		await act(() => setPreference('language', 'fr'));

		expect(result.current(100)).toBe('85\u00a0€');
	});
});
