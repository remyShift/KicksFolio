import { act, renderHook } from '@testing-library/react-native';

import { sneakerFilteringProvider } from '@/d/SneakerFiltering';
import { useLocalSneakerData } from '@/hooks/useLocalSneakerData';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';
import { BrandId, Sneaker, SneakerStatus } from '@/types/sneaker';

jest.mock('@/store/useSizeUnitStore', () => ({
	useSizeUnitStore: jest.fn(),
}));

jest.mock('@/d/SneakerFiltering', () => ({
	sneakerFilteringProvider: {
		getUniqueValues: jest.fn(),
		filterSneakers: jest.fn(),
		sortSneakers: jest.fn(),
	},
}));

jest.mock('@/domain/SneakerFilterInterface', () => ({
	SneakerFilterInterface: {
		getUniqueValues: jest.fn((sneakers, currentUnit, fn) => {
			try {
				return fn(sneakers, currentUnit);
			} catch (error) {
				console.error('❌ Error getting unique values:', error);
				return {
					brands: [],
					sizes: [],
					conditions: [],
					statuses: [],
				};
			}
		}),
		filterSneakers: jest.fn((sneakers, filters, currentUnit, fn) => {
			try {
				return fn(sneakers, filters, currentUnit);
			} catch (error) {
				console.error('❌ Error filtering sneakers:', error);
				return sneakers;
			}
		}),
		sortSneakers: jest.fn(
			(sneakers, sortBy, sortOrder, currentUnit, fn) => {
				try {
					return fn(sneakers, sortBy, sortOrder, currentUnit);
				} catch (error) {
					console.error('❌ Error sorting sneakers:', error);
					return sneakers;
				}
			}
		),
	},
}));

const mockSneakerFiltering = jest.mocked(sneakerFilteringProvider);

const mockSneakers: Sneaker[] = [
	{
		id: '1',
		model: 'Air Max 90',
		brand_id: BrandId.Nike,
		size_eu: 42,
		size_us: 8.5,
		condition: 8,
		status_id: SneakerStatus.ROCKING,
		estimated_value: 150,
		price_paid: 120,
		user_id: 'user1',
		images: [],
		description: 'Air Max 90',
	},
	{
		id: '2',
		model: 'Stan Smith',
		brand_id: BrandId.Adidas,
		size_eu: 43,
		size_us: 9,
		condition: 9,
		status_id: SneakerStatus.STOCKING,
		estimated_value: 100,
		price_paid: 80,
		user_id: 'user1',
		images: [],
		description: 'Stan Smith',
	},
];

describe('useLocalSneakerData', () => {
	const mockSizeUnitStore = {
		currentUnit: 'EU' as const,
	};

	beforeEach(() => {
		jest.mocked(useSizeUnitStore).mockReturnValue(mockSizeUnitStore);

		mockSneakerFiltering.getUniqueValues.mockReturnValue({
			brands: ['Nike', 'Adidas'],
			sizes: ['42', '43'],
			conditions: ['8', '9'],
			statuses: [SneakerStatus.ROCKING, SneakerStatus.STOCKING],
		});
		mockSneakerFiltering.filterSneakers.mockReturnValue(mockSneakers);
		mockSneakerFiltering.sortSneakers.mockReturnValue(mockSneakers);

		jest.clearAllMocks();
	});

	describe('initial state', () => {
		it('should have correct initial state', async () => {
			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			expect(result.current.showFilters).toBe(false);
			expect(result.current.sortBy).toBe('name');
			expect(result.current.sortOrder).toBe('asc');
			expect(result.current.filters).toEqual({
				brands: [],
				sizes: [],
				conditions: [],
				statuses: [],
			});
		});

		it('should compute unique values using provider', async () => {
			await renderHook(() => useLocalSneakerData(mockSneakers));

			expect(mockSneakerFiltering.getUniqueValues).toHaveBeenCalledWith(
				mockSneakers,
				'EU'
			);
		});

		it('should compute filtered sneakers using provider', async () => {
			await renderHook(() => useLocalSneakerData(mockSneakers));

			expect(mockSneakerFiltering.filterSneakers).toHaveBeenCalledWith(
				mockSneakers,
				{
					brands: [],
					sizes: [],
					conditions: [],
					statuses: [],
				},
				'EU'
			);
		});

		it('should compute sorted sneakers using provider', async () => {
			await renderHook(() => useLocalSneakerData(mockSneakers));

			expect(mockSneakerFiltering.sortSneakers).toHaveBeenCalledWith(
				mockSneakers,
				'name',
				'asc',
				'EU'
			);
		});
	});

	describe('toggleFilters', () => {
		it('should toggle filter visibility', async () => {
			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			expect(result.current.showFilters).toBe(false);

			await act(() => {
				result.current.toggleFilters();
			});

			expect(result.current.showFilters).toBe(true);

			await act(() => {
				result.current.toggleFilters();
			});

			expect(result.current.showFilters).toBe(false);
		});
	});

	describe('toggleSort', () => {
		it('should change sort option and reset to asc', async () => {
			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			await act(() => {
				result.current.toggleSort('brand');
			});

			expect(result.current.sortBy).toBe('brand');
			expect(result.current.sortOrder).toBe('asc');
		});

		it('should toggle sort order for same option', async () => {
			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			await act(() => {
				result.current.toggleSort('name');
			});

			expect(result.current.sortBy).toBe('name');
			expect(result.current.sortOrder).toBe('desc');

			await act(() => {
				result.current.toggleSort('name');
			});

			expect(result.current.sortOrder).toBe('asc');
		});
	});

	describe('updateFilter', () => {
		it('should add filter', async () => {
			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			await act(() => {
				result.current.updateFilter('brands', ['Nike']);
			});

			expect(result.current.filters).toEqual({
				brands: ['Nike'],
				sizes: [],
				conditions: [],
				statuses: [],
			});
		});

		it('should remove filter when value is undefined', async () => {
			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			await act(() => {
				result.current.updateFilter('brands', ['Nike']);
			});

			expect(result.current.filters).toEqual({
				brands: ['Nike'],
				sizes: [],
				conditions: [],
				statuses: [],
			});

			await act(() => {
				result.current.updateFilter('brands', []);
			});

			expect(result.current.filters).toEqual({
				brands: [],
				sizes: [],
				conditions: [],
				statuses: [],
			});
		});

		it('should update multiple filters', async () => {
			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			await act(() => {
				result.current.updateFilter('brands', ['Nike']);
				result.current.updateFilter('conditions', ['8']);
			});

			expect(result.current.filters).toEqual({
				brands: ['Nike'],
				sizes: [],
				conditions: ['8'],
				statuses: [],
			});
		});
	});

	describe('clearFilters', () => {
		it('should clear all filters', async () => {
			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			await act(() => {
				result.current.updateFilter('brands', ['Nike']);
				result.current.updateFilter('conditions', ['8']);
			});

			expect(result.current.filters).toEqual({
				brands: ['Nike'],
				sizes: [],
				conditions: ['8'],
				statuses: [],
			});

			await act(() => {
				result.current.clearFilters();
			});

			expect(result.current.filters).toEqual({
				brands: [],
				sizes: [],
				conditions: [],
				statuses: [],
			});
		});
	});

	describe('error handling', () => {
		it('should handle getUniqueValues error gracefully', async () => {
			mockSneakerFiltering.getUniqueValues.mockImplementation(() => {
				throw new Error('Provider error');
			});

			const consoleSpy = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			expect(result.current.uniqueValues).toEqual({
				brands: [],
				sizes: [],
				conditions: [],
				statuses: [],
			});
			expect(consoleSpy).toHaveBeenCalledWith(
				'❌ Error getting unique values:',
				expect.any(Error)
			);

			consoleSpy.mockRestore();
		});

		it('should handle filterSneakers error gracefully', async () => {
			mockSneakerFiltering.filterSneakers.mockImplementation(() => {
				throw new Error('Filter error');
			});

			const consoleSpy = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			expect(result.current.filteredAndSortedSneakers).toBe(mockSneakers);
			expect(consoleSpy).toHaveBeenCalledWith(
				'❌ Error filtering sneakers:',
				expect.any(Error)
			);

			consoleSpy.mockRestore();
		});

		it('should handle sortSneakers error gracefully', async () => {
			mockSneakerFiltering.sortSneakers.mockImplementation(() => {
				throw new Error('Sort error');
			});

			const consoleSpy = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			const { result } = await renderHook(() =>
				useLocalSneakerData(mockSneakers)
			);

			expect(consoleSpy).toHaveBeenCalledWith(
				'❌ Error sorting sneakers:',
				expect.any(Error)
			);

			consoleSpy.mockRestore();
		});
	});
});
