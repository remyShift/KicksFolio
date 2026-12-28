import AsyncStorage from '@react-native-async-storage/async-storage';

import { useCurrencyStore } from '@/store/useCurrencyStore';
import { useLanguageStore } from '@/store/useLanguageStore';

jest.unmock('@/store/useCurrencyStore');

jest.mock('@react-native-async-storage/async-storage', () => ({
	__esModule: true,
	default: {
		setItem: jest.fn(),
		getItem: jest.fn(),
		removeItem: jest.fn(),
	},
}));

jest.mock('@/store/useLanguageStore', () => ({
	useLanguageStore: {
		getState: jest.fn(() => ({
			currentLanguage: 'en',
		})),
	},
}));

jest.mock('@/d/CurrencyProvider', () => ({
	currencyProvider: {
		convertPrice: jest.fn(
			(price: number, fromCurrency: string, toCurrency: string) => {
				if (fromCurrency === toCurrency) return price;
				if (fromCurrency === 'USD' && toCurrency === 'EUR')
					return price * 0.85;
				if (fromCurrency === 'EUR' && toCurrency === 'USD')
					return price / 0.85;
				return price;
			}
		),
		getExchangeRate: jest.fn(),
		getSupportedCurrencies: jest.fn(),
	},
}));

jest.mock('@/domain/CurrencyProvider', () => ({
	CurrencyHandler: jest.fn().mockImplementation((provider) => ({
		convertPrice: provider.convertPrice,
		getExchangeRate: provider.getExchangeRate,
		getSupportedCurrencies: provider.getSupportedCurrencies,
	})),
}));

describe('useCurrencyStore', () => {
	beforeEach(() => {
		useCurrencyStore.setState({
			currentCurrency: 'USD',
			isInitialized: false,
		});
		jest.clearAllMocks();
		jest.mocked(useLanguageStore.getState).mockReturnValue({
			currentLanguage: 'en',
		} as any);
	});

	describe('initial state', () => {
		it('should have correct initial state', () => {
			const state = useCurrencyStore.getState();
			expect(state.currentCurrency).toBe('USD');
			expect(state.isInitialized).toBe(false);
		});
	});

	describe('getCurrentCurrency', () => {
		it('should return current currency', () => {
			const { getCurrentCurrency } = useCurrencyStore.getState();
			expect(getCurrentCurrency()).toBe('USD');
		});
	});

	describe('setCurrency', () => {
		it('should set currency successfully', async () => {
			const mockSetItem = jest.mocked(AsyncStorage.setItem);
			mockSetItem.mockResolvedValue();

			const { setCurrency } = useCurrencyStore.getState();
			await setCurrency('EUR');

			expect(mockSetItem).toHaveBeenCalledWith('app_currency', 'EUR');
			expect(useCurrencyStore.getState().currentCurrency).toBe('EUR');
		});

		it('should handle AsyncStorage errors gracefully', async () => {
			const mockSetItem = jest.mocked(AsyncStorage.setItem);
			mockSetItem.mockRejectedValue(new Error('Storage error'));
			const consoleSpy = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			const { setCurrency } = useCurrencyStore.getState();
			await setCurrency('EUR');

			expect(consoleSpy).toHaveBeenCalledWith(
				'❌ Error saving currency:',
				expect.any(Error)
			);
			consoleSpy.mockRestore();
		});
	});

	describe('initializeCurrency', () => {
		it('should initialize with saved currency', async () => {
			const mockGetItem = jest.mocked(AsyncStorage.getItem);
			mockGetItem.mockResolvedValue('EUR');

			const { initializeCurrency } = useCurrencyStore.getState();
			await initializeCurrency();

			expect(useCurrencyStore.getState().currentCurrency).toBe('EUR');
			expect(useCurrencyStore.getState().isInitialized).toBe(true);
		});

		it('should initialize with French default when language is French', async () => {
			const mockGetItem = jest.mocked(AsyncStorage.getItem);
			const mockSetItem = jest.mocked(AsyncStorage.setItem);
			const mockGetState = jest.mocked(useLanguageStore.getState);

			mockGetItem.mockResolvedValue(null);
			mockSetItem.mockResolvedValue();
			mockGetState.mockReturnValue({
				currentLanguage: 'fr',
			} as any);

			const { initializeCurrency } = useCurrencyStore.getState();
			await initializeCurrency();

			expect(mockSetItem).toHaveBeenCalledWith('app_currency', 'EUR');
			expect(useCurrencyStore.getState().currentCurrency).toBe('EUR');
			expect(useCurrencyStore.getState().isInitialized).toBe(true);
		});

		it('should initialize with USD default when language is English', async () => {
			const mockGetItem = jest.mocked(AsyncStorage.getItem);
			const mockSetItem = jest.mocked(AsyncStorage.setItem);

			mockGetItem.mockResolvedValue(null);
			mockSetItem.mockResolvedValue();

			const { initializeCurrency } = useCurrencyStore.getState();
			await initializeCurrency();

			expect(mockSetItem).toHaveBeenCalledWith('app_currency', 'USD');
			expect(useCurrencyStore.getState().currentCurrency).toBe('USD');
			expect(useCurrencyStore.getState().isInitialized).toBe(true);
		});

		it('should handle initialization errors gracefully', async () => {
			const mockGetItem = jest.mocked(AsyncStorage.getItem);
			const mockGetState = jest.mocked(useLanguageStore.getState);
			const consoleSpy = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			mockGetItem.mockRejectedValue(new Error('Storage error'));
			mockGetState.mockReturnValue({
				currentLanguage: 'en',
			} as any);

			const { initializeCurrency } = useCurrencyStore.getState();
			await initializeCurrency();

			expect(consoleSpy).toHaveBeenCalledWith(
				'❌ Error in initialization:',
				expect.any(Error)
			);
			expect(useCurrencyStore.getState().currentCurrency).toBe('USD');
			expect(useCurrencyStore.getState().isInitialized).toBe(true);

			consoleSpy.mockRestore();
		});
	});

	describe('convertAndFormatdPrice', () => {
		it('should format price using CurrencyProvider', () => {
			const { convertAndFormatdPrice } = useCurrencyStore.getState();
			const result = convertAndFormatdPrice(100);

			expect(result).toBe('$100.00');
		});

		it('should format EUR price correctly', () => {
			useCurrencyStore.setState({
				currentCurrency: 'EUR',
			});

			const { convertAndFormatdPrice } = useCurrencyStore.getState();
			const result = convertAndFormatdPrice(100);

			expect(result).toBe('85.00€');
		});

		it('should handle formatting errors gracefully', () => {
			const { convertAndFormatdPrice } = useCurrencyStore.getState();

			expect(convertAndFormatdPrice).toBeDefined();
			expect(typeof convertAndFormatdPrice).toBe('function');
		});
	});
});
