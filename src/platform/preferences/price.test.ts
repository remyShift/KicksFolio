import { act, renderHook } from '@testing-library/react-native';

import { setPreference } from './preferences';
import { formatPrice, useFormatPrice } from './price';

describe('formatPrice', () => {
	it.each([
		[100, 'USD', 'en', '$100.00'],
		[99.99, 'USD', 'en', '$99.99'],
		[0, 'USD', 'en', '$0.00'],
		[1234567.5, 'USD', 'en', '$1,234,567.50'],
		[50.5, 'EUR', 'en', '€42.92'],
		// The spaces do not break, so that the amount stays in one piece.
		[1040, 'EUR', 'fr', '884,00\u00a0€'],
		[1234567.5, 'USD', 'fr', '1\u202f234\u202f567,50\u00a0$'],
	] as const)(
		'shows %d dollars in %s and in %s as %s',
		(dollars, currency, language, shown) => {
			expect(formatPrice(dollars, currency, language)).toBe(shown);
		}
	);
});

describe('useFormatPrice', () => {
	it('follows the chosen currency and language', async () => {
		const { result } = await renderHook(() => useFormatPrice());
		expect(result.current(100)).toBe('$100.00');

		await act(() => setPreference('currency', 'EUR'));

		expect(result.current(100)).toBe('€85.00');

		await act(() => setPreference('language', 'fr'));

		expect(result.current(100)).toBe('85,00\u00a0€');
	});
});
