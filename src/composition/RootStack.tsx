import { NavigationBar } from 'expo-navigation-bar';
import { Stack } from 'expo-router';

import type { useMyAccount } from '@/modules/account';
import { useIsDark } from '@/ui/theme/use-colors';

type RootStackProps = Pick<ReturnType<typeof useMyAccount>, 'status'>;

/** Which screens exist, depending on who is signed in. */
export function RootStack({ status }: RootStackProps) {
	const isSignedIn = status === 'signedIn';
	const isUnfinished = status === 'unfinished';
	// Both bars follow the theme of the phone when nothing sets them.
	const barStyle = useIsDark() ? 'light' : 'dark';

	return (
		<>
			<NavigationBar style={barStyle} />
			<Stack
				screenOptions={{ headerShown: false, statusBarStyle: barStyle }}
			>
				{/* While the account loads after a sign in too, to stay on its screen. */}
				<Stack.Protected guard={!isSignedIn && !isUnfinished}>
					<Stack.Screen name="(auth)" />
					<Stack.Screen name="share-collection/anonymous-settings" />
				</Stack.Protected>

				<Stack.Protected guard={isUnfinished}>
					<Stack.Screen name="finish-sign-up" />
				</Stack.Protected>

				{/* Before the shared collections: where signing in leads. */}
				<Stack.Protected guard={isSignedIn}>
					<Stack.Screen name="(app)" />
				</Stack.Protected>

				<Stack.Screen name="share-collection/[shareToken]" />
			</Stack>
		</>
	);
}
