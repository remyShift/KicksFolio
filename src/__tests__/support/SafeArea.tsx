import type { ReactNode } from 'react';

import { SafeAreaProvider } from 'react-native-safe-area-context';

/** A phone with a home indicator. */
const PHONE = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, right: 0, bottom: 34, left: 0 },
};

/** What Expo Router puts around the app. */
export const SafeArea = ({ children }: { children: ReactNode }) => (
	<SafeAreaProvider initialMetrics={PHONE}>{children}</SafeAreaProvider>
);
