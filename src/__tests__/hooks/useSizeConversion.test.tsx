import { renderHook } from '@testing-library/react-native';

import { useSizeConversion } from '@/hooks/useSizeConversion';
import { BrandId, Sneaker, SneakerStatus } from '@/types/sneaker';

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

	const mockSneaker: Sneaker = {
		id: '1',
		model: 'Air Max 90',
		brand_id: BrandId.Nike,
		size_eu: 42,
		size_us: 8.5,
		condition: 9,
		status_id: SneakerStatus.STOCKING,
		price_paid: 150,
		estimated_value: 200,
		user_id: 'user-1',
		images: [],
		description: '',
		sku: '',
		gender: 'men',
		og_box: true,
		ds: false,
	};

	describe('getSizeForCurrentUnit', () => {
		it('should return EU size when current unit is EU', async () => {
			useSizeUnitStore.mockReturnValue({
				currentUnit: 'EU',
			});

			const { result } = await renderHook(() => useSizeConversion());
			const size = result.current.getSizeForCurrentUnit(mockSneaker);

			expect(size).toBe(42);
		});

		it('should return US size when current unit is US', async () => {
			useSizeUnitStore.mockReturnValue({
				currentUnit: 'US',
			});

			const { result } = await renderHook(() => useSizeConversion());
			const size = result.current.getSizeForCurrentUnit(mockSneaker);

			expect(size).toBe(8.5);
		});
	});

	describe('formatSizeForDisplay', () => {
		it('should format size for display directly', async () => {
			useSizeUnitStore.mockReturnValue({
				currentUnit: 'EU',
			});

			const { result } = await renderHook(() => useSizeConversion());
			const formattedSize =
				result.current.formatSizeForDisplay(mockSneaker);

			expect(formattedSize).toBe('42 EU');
		});
	});

	describe('convertToCurrentUnit', () => {
		it('should convert size to current unit directly', async () => {
			useSizeUnitStore.mockReturnValue({
				currentUnit: 'EU',
			});

			const { result } = await renderHook(() => useSizeConversion());
			const convertedSize = result.current.convertToCurrentUnit(
				8.5,
				'US',
				'men'
			);

			expect(convertedSize).toBe(42);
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
