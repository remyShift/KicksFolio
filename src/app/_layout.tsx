import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import Toast from 'react-native-toast-message';

import { useFonts } from 'expo-font';
import { router } from 'expo-router';

import { vexo } from 'vexo-analytics';

import SplashScreen from '@/components/screens/SplashScreen/SplashScreen';
import { AppProviders } from '@/composition/AppProviders';
import { useGreetArrival } from '@/composition/arrival';
import { RootStack } from '@/composition/RootStack';
import { SessionProvider, useSession } from '@/contexts/authContext';
import { useAppInitialization } from '@/hooks/useAppInitialization';
import '@/locales/i18n';
import { useReceiveNotifications } from '@/modules/notifications';
import { usePreferences } from '@/platform/preferences/preferences';
import { useSplashScreenStore } from '@/store/useSplashScreenStore';
import { toastConfig } from '@/ui/toast-config';

import '../styles/global.css';

if (!__DEV__) {
	vexo(process.env.EXPO_PUBLIC_VEXO_API_KEY as string);
}

const FONTS = {
	Actonia: require('../assets/fonts/Actonia.ttf'),
	'Syne-ExtraBold': require('../assets/fonts/Syne-ExtraBold.ttf'),
	'Syne-SemiBold': require('../assets/fonts/Syne-SemiBold.ttf'),
	OpenSans: require('../assets/fonts/OpenSans-Regular.ttf'),
	'OpenSans-Bold': require('../assets/fonts/OpenSans-Bold.ttf'),
	'OpenSans-BoldItalic': require('../assets/fonts/OpenSans-BoldItalic.ttf'),
} as const;

function AppContent() {
	const [fontsLoaded] = useFonts(FONTS);
	const { isInitializing } = useAppInitialization(fontsLoaded);
	const { isVisible } = useSplashScreenStore();

	if (!fontsLoaded) {
		return null;
	}

	if (isInitializing || isVisible) {
		return <SplashScreen />;
	}

	return <RootNavigator />;
}

function RootNavigator() {
	const { user, isLoading } = useSession();

	useReceiveNotifications({
		language: usePreferences(({ language }) => language),
		onOpened: (accountId) =>
			router.push(`/(app)/(tabs)/search/${accountId}`),
	});
	useGreetArrival();

	if (isLoading) {
		return null;
	}

	return <RootStack isSignedIn={!!user} />;
}

export default function RootLayout() {
	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			{/* Every screen is light, whatever the theme of the phone. */}
			<StatusBar barStyle="dark-content" />
			<KeyboardProvider>
				<SessionProvider>
					<AppProviders>
						<AppContent />
						<Toast topOffset={60} config={toastConfig} />
					</AppProviders>
				</SessionProvider>
			</KeyboardProvider>
		</GestureHandlerRootView>
	);
}
