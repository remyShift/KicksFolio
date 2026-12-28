import { renderHook } from '@testing-library/react-native';

import { useSizeConversion } from '@/hooks/useSizeConversion';
import type { SizeUnit } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';

// The setup file replaces it.
jest.unmock('@/hooks/useSizeConversion');

async function setup(sizeUnit: SizeUnit) {
	usePreferences.setState({ sizeUnit });
	const { result } = await renderHook(() => useSizeConversion());
	return result.current;
}

describe('useSizeConversion', () => {
	it('converts to the preferred unit', async () => {
		const { currentUnit, convertToCurrentUnit } = await setup('EU');

		expect(currentUnit).toBe('EU');
		expect(convertToCurrentUnit(8.5, 'US')).toBe(42);
	});

	it.each([
		[41.5, 'EU'],
		[17, 'US'],
	] as const)('keeps %d %s as it is in its own unit', async (size, unit) => {
		const { convertToCurrentUnit } = await setup(unit);

		expect(convertToCurrentUnit(size, unit)).toBe(size);
	});

	it('converts a size that exists for women only', async () => {
		const { convertToCurrentUnit } = await setup('EU');

		expect(convertToCurrentUnit(17, 'US')).toBe(50);
	});

	it('has no answer for a size out of the chart', async () => {
		const { convertToCurrentUnit } = await setup('US');

		expect(convertToCurrentUnit(41.5, 'EU')).toBeNull();
	});

	it('guesses the unit of a size', async () => {
		const { getOriginalUnit } = await setup('EU');

		expect(getOriginalUnit(8.5)).toBe('US');
	});
});
