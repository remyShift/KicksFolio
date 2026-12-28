import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import Toast from 'react-native-toast-message';

import { useFonts } from 'expo-font';

import { vexo } from 'vexo-analytics';

import { AppProviders } from '@/composition/AppProviders';
import { useGreetArrival } from '@/composition/arrival';
import { visitProfile } from '@/composition/profile/visit-profile';
import { RootStack } from '@/composition/RootStack';
import { Startup } from '@/composition/startup/Startup';
import { useSignOut } from '@/composition/use-sign-out';
import '@/locales/i18n';
import { UnreachableAccount, useMyAccount } from '@/modules/account';
import { useReceiveNotifications } from '@/modules/notifications';
import { usePreferences } from '@/platform/preferences/preferences';
import { toastConfig } from '@/ui/toast-config';

import '../styles/global.css';

if (!__DEV__) {
	vexo(process.env.EXPO_PUBLIC_VEXO_API_KEY as string, {
		// It records the screen as it is, prices and emails included.
		sessionReplay: false,
	});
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
	const [areFontsLoaded] = useFonts(FONTS);
	if (!areFontsLoaded) return null;

	return (
		<Startup>
			<RootNavigator />
		</Startup>
	);
}

function RootNavigator() {
	const { status } = useMyAccount();
	const signOut = useSignOut();

	useReceiveNotifications({
		language: usePreferences(({ language }) => language),
		onOpened: visitProfile,
	});
	useGreetArrival();

	if (status === 'unreachable') {
		return <UnreachableAccount onSignOut={signOut} />;
	}

	return <RootStack status={status} />;
}

export default function RootLayout() {
	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			{/* Every screen is light, whatever the theme of the phone. */}
			<StatusBar barStyle="dark-content" />
			<KeyboardProvider>
				<AppProviders>
					<AppContent />
					<Toast topOffset={60} config={toastConfig} />
				</AppProviders>
			</KeyboardProvider>
		</GestureHandlerRootView>
	);
}
