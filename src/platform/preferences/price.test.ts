import { act, renderHook } from '@testing-library/react-native';

import { setPreference } from './preferences';
import { formatPrice, useFormatPrice } from './price';

describe('formatPrice', () => {
	it.each([
		[100, 'USD', '$100.00'],
		[99.99, 'USD', '$99.99'],
		[0, 'USD', '$0.00'],
		[100, 'EUR', '85.00€'],
		[50.5, 'EUR', '42.92€'],
	] as const)('shows %d dollars in %s as %s', (dollars, currency, shown) => {
		expect(formatPrice(dollars, currency)).toBe(shown);
	});
});

describe('useFormatPrice', () => {
	it('follows the chosen currency', async () => {
		const { result } = await renderHook(() => useFormatPrice());
		expect(result.current(100)).toBe('$100.00');

		await act(() => setPreference('currency', 'EUR'));

		expect(result.current(100)).toBe('85.00€');
	});
});
