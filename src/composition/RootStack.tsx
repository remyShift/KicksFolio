import { Stack } from 'expo-router';

/** Which screens exist, for someone signed in or not. */
export function RootStack({ isSignedIn }: { isSignedIn: boolean }) {
	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected guard={!isSignedIn}>
				<Stack.Screen name="(auth)" />
				<Stack.Screen name="share-collection/anonymous-settings" />
			</Stack.Protected>

			{/* Before the shared collections: where signing in leads. */}
			<Stack.Protected guard={isSignedIn}>
				<Stack.Screen name="(app)" />
			</Stack.Protected>

			<Stack.Screen name="share-collection/[shareToken]" />
		</Stack>
	);
}
