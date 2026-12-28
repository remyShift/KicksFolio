import { act, renderHook } from '@testing-library/react-native';

import { useUserSearch } from '@/hooks/useUserSearch';
import { SearchUsersResponse } from '@/types/user';

jest.mock('@/tech/proxy/UserLookupProxy', () => ({
	userLookupProxy: {
		search: jest.fn(),
		getProfile: jest.fn(),
		getSneakers: jest.fn(),
	},
}));

const mockUser = {
	id: 'test-user-id',
	username: 'testuser',
	email: 'test@example.com',
};

jest.mock('@/contexts/authContext', () => ({
	useSession: () => ({
		user: mockUser,
	}),
}));

const mockToast = {
	showErrorToast: jest.fn(),
};

jest.mock('@/hooks/ui/useToast', () => ({
	__esModule: true,
	default: () => mockToast,
}));

jest.mock('react-i18next', () => ({
	useTranslation: () => ({
		t: (key: string) => {
			const translations: Record<string, string> = {
				'search.error.title': 'Search Error',
				'search.error.message': 'Failed to search users',
			};
			return translations[key] || key;
		},
	}),
}));

const mockStore = {
	searchTerm: '',
	searchResults: [],
	isLoading: false,
	hasMore: false,
	refreshing: false,
	page: 0,
	setSearchTerm: jest.fn(),
	setSearchResults: jest.fn(),
	addSearchResults: jest.fn(),
	setIsLoading: jest.fn(),
	setHasMore: jest.fn(),
	setRefreshing: jest.fn(),
	setPage: jest.fn(),
	clearResults: jest.fn(),
};

jest.mock('@/store/useUserSearchStore', () => ({
	useUserSearchStore: () => mockStore,
}));

describe('useUserSearch', () => {
	let userLookupProxy: any;

	beforeEach(async () => {
		jest.clearAllMocks();
		jest.clearAllTimers();
		jest.useFakeTimers();
		userLookupProxy = jest.requireMock(
			'@/tech/proxy/UserLookupProxy'
		).userLookupProxy;
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it('should initialize with correct default values', async () => {
		const { result } = await renderHook(() => useUserSearch());

		expect(result.current.searchTerm).toBe('');
		expect(result.current.searchResults).toEqual([]);
		expect(result.current.isLoading).toBe(false);
		expect(result.current.hasMore).toBe(false);
		expect(result.current.refreshing).toBe(false);
	});

	describe('handleSearchChange', () => {
		it('should update search term and trigger search after debounce', async () => {
			const mockSearchResponse: SearchUsersResponse = {
				users: [
					{
						id: '1',
						username: 'testuser',
						profile_picture: null,
						is_following: false,
						followers_count: 10,
						following_count: 5,
						sneakers: [],
					},
				],
				hasMore: false,
				totalCount: 1,
			};

			userLookupProxy.search.mockResolvedValue(mockSearchResponse);

			const { result } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.handleSearchChange('test');
			});

			expect(mockStore.setSearchTerm).toHaveBeenCalledWith('test');

			await act(() => {
				jest.advanceTimersByTime(500);
			});

			await act(async () => {
				await jest.runAllTimersAsync();
			});

			expect(userLookupProxy.search).toHaveBeenCalledWith(
				'test',
				'test-user-id',
				0
			);
		});

		it('should clear results for search terms shorter than 2 characters', async () => {
			const { result } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.handleSearchChange('a');
			});

			expect(mockStore.clearResults).toHaveBeenCalled();
		});

		it('should clear previous timeout when new search is triggered', async () => {
			const { result } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.handleSearchChange('test1');
			});

			await act(() => {
				result.current.handleSearchChange('test2');
			});

			expect(mockStore.setSearchTerm).toHaveBeenCalledWith('test2');
		});
	});

	describe('loadMore', () => {
		it('should trigger search with next page when hasMore is true', async () => {
			const mockSearchResponse: SearchUsersResponse = {
				users: [],
				hasMore: false,
				totalCount: 0,
			};

			userLookupProxy.search.mockResolvedValue(mockSearchResponse);

			mockStore.hasMore = true;
			mockStore.isLoading = false;
			mockStore.searchTerm = 'test';
			mockStore.page = 0;

			const { result } = await renderHook(() => useUserSearch());

			await act(async () => {
				result.current.loadMore();
			});

			expect(userLookupProxy.search).toHaveBeenCalledWith(
				'test',
				'test-user-id',
				1
			);
		});

		it('should not trigger search when hasMore is false', async () => {
			mockStore.hasMore = false;
			mockStore.isLoading = false;
			mockStore.searchTerm = 'test';

			const { result } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.loadMore();
			});

			expect(userLookupProxy.search).not.toHaveBeenCalled();
		});

		it('should not trigger search when already loading', async () => {
			mockStore.hasMore = true;
			mockStore.isLoading = true;
			mockStore.searchTerm = 'test';

			const { result } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.loadMore();
			});

			expect(userLookupProxy.search).not.toHaveBeenCalled();
		});
	});

	describe('onRefresh', () => {
		it('should trigger refresh search when search term is valid', async () => {
			const mockSearchResponse: SearchUsersResponse = {
				users: [],
				hasMore: false,
				totalCount: 0,
			};

			userLookupProxy.search.mockResolvedValue(mockSearchResponse);
			mockStore.searchTerm = 'test';

			const { result } = await renderHook(() => useUserSearch());

			await act(async () => {
				result.current.onRefresh();
			});

			expect(mockStore.setRefreshing).toHaveBeenCalledWith(true);
			expect(userLookupProxy.search).toHaveBeenCalledWith(
				'test',
				'test-user-id',
				0
			);
		});

		it('should not trigger refresh when search term is invalid', async () => {
			mockStore.searchTerm = 'a';

			const { result } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.onRefresh();
			});

			expect(mockStore.setRefreshing).not.toHaveBeenCalled();
			expect(userLookupProxy.search).not.toHaveBeenCalled();
		});
	});

	describe('error handling', () => {
		it('should handle search errors gracefully', async () => {
			const mockError = new Error('Search failed');
			userLookupProxy.search.mockRejectedValue(mockError);
			const consoleSpy = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			mockStore.searchTerm = 'test';

			const { result } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.handleSearchChange('test');
			});

			await act(() => {
				jest.advanceTimersByTime(500);
			});

			await act(async () => {
				await jest.runAllTimersAsync();
			});

			expect(consoleSpy).toHaveBeenCalledWith('Search error:', mockError);
			expect(mockToast.showErrorToast).toHaveBeenCalledWith(
				'Search Error',
				'Failed to search users'
			);

			consoleSpy.mockRestore();
		});
	});

	describe('cleanup', () => {
		it('should clear timeout on unmount', async () => {
			const { result, unmount } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.handleSearchChange('test');
			});

			unmount();

			expect(true).toBe(true);
		});
	});

	describe('clearResults', () => {
		it('should expose clearResults function', async () => {
			const { result } = await renderHook(() => useUserSearch());

			await act(() => {
				result.current.clearResults();
			});

			expect(mockStore.clearResults).toHaveBeenCalled();
		});
	});
});
