import AsyncStorage from '@react-native-async-storage/async-storage';

import { cleanup } from '@testing-library/react-native';

import i18n from '@/locales/i18n';

import './stores';
import './ui';

process.env.EXPO_PUBLIC_SERVER_URL = 'https://server.test';

afterEach(async () => {
	await cleanup();
	await AsyncStorage.clear();
	jest.clearAllTimers();
});

jest.mock('@react-native-async-storage/async-storage', () =>
	jest.requireActual(
		'@react-native-async-storage/async-storage/jest/async-storage-mock'
	)
);

jest.mock('expo-secure-store', () => ({
	getItem: jest.fn().mockReturnValue(null),
	setItem: jest.fn(),
	getItemAsync: jest.fn().mockResolvedValue(null),
	setItemAsync: jest.fn().mockResolvedValue(undefined),
	deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-notifications', () => ({
	setNotificationHandler: jest.fn(),
	getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'denied' }),
	requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'denied' }),
	getExpoPushTokenAsync: jest.fn(),
	setBadgeCountAsync: jest.fn().mockResolvedValue(true),
	useLastNotificationResponse: jest.fn(() => null),
	clearLastNotificationResponse: jest.fn(),
}));

jest.mock('expo-font', () => ({
	loadAsync: jest.fn().mockResolvedValue(undefined),
	isLoaded: jest.fn().mockReturnValue(true),
	useFonts: () => [true, null],
	unloadAsync: jest.fn(),
	loadedNativeFonts: [],
}));

jest.mock('@shopify/flash-list', () => ({
	__esModule: true,
	FlashList: 'FlashList',
}));
jest.mock('expo-router', () => ({
	Link: ({ children }: { children: React.ReactNode }) => children,
	useLocalSearchParams: jest.fn().mockReturnValue({ newUser: 'true' }),
	useSegments: jest.fn().mockReturnValue([]),
	router: {
		push: jest.fn(),
		replace: jest.fn(),
		back: jest.fn(),
	},
}));

beforeAll(async () => {
	if (!i18n.isInitialized) {
		await i18n.init();
	}
	await i18n.changeLanguage('en');
});

afterEach(async () => {
	await cleanup();
	jest.clearAllMocks();
});
