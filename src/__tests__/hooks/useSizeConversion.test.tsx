import { renderHook } from '@testing-library/react-native';

import { useSizeConversion } from '@/hooks/useSizeConversion';

jest.mock('@/store/useSizeUnitStore', () => ({
	useSizeUnitStore: jest.fn(() => ({
		currentUnit: 'EU',
	})),
}));

jest.unmock('@/hooks/useSizeConversion');

describe('useSizeConversion', () => {
	let useSizeUnitStore: any;

	beforeEach(async () => {
		jest.clearAllMocks();

		const storeModule = jest.requireMock('@/store/useSizeUnitStore');
		useSizeUnitStore = jest.mocked(storeModule.useSizeUnitStore);
	});

	describe('convertToCurrentUnit', () => {
		it('should convert size to current unit directly', async () => {
			useSizeUnitStore.mockReturnValue({
				currentUnit: 'EU',
			});

			const { result } = await renderHook(() => useSizeConversion());
			const convertedSize = result.current.convertToCurrentUnit(
				8.5,
				'US'
			);

			expect(convertedSize).toBe(42);
		});

		it.each([
			[41.5, 'EU'],
			[17, 'US'],
		] as const)(
			'should keep %d %s as it is in its own unit',
			async (size, unit) => {
				useSizeUnitStore.mockReturnValue({ currentUnit: unit });

				const { result } = await renderHook(() => useSizeConversion());

				expect(result.current.convertToCurrentUnit(size, unit)).toBe(
					size
				);
			}
		);

		it('should convert a size that exists for women only', async () => {
			useSizeUnitStore.mockReturnValue({ currentUnit: 'EU' });

			const { result } = await renderHook(() => useSizeConversion());

			expect(result.current.convertToCurrentUnit(17, 'US')).toBe(50);
		});

		it('should have no answer for a size out of the chart', async () => {
			useSizeUnitStore.mockReturnValue({
				currentUnit: 'US',
			});

			const { result } = await renderHook(() => useSizeConversion());

			expect(result.current.convertToCurrentUnit(41.5, 'EU')).toBeNull();
		});
	});

	describe('getOriginalUnit', () => {
		it('should detect original unit directly', async () => {
			const { result } = await renderHook(() => useSizeConversion());
			const unit = result.current.getOriginalUnit(8.5);

			expect(unit).toBe('US');
		});
	});

	describe('currentUnit', () => {
		it('should return current unit from store', async () => {
			useSizeUnitStore.mockReturnValue({
				currentUnit: 'US',
			});

			const { result } = await renderHook(() => useSizeConversion());

			expect(result.current.currentUnit).toBe('US');
		});
	});
});
