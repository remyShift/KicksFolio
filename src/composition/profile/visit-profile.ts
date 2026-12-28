import { router } from 'expo-router';

/** From anywhere, with the search under it to go back to. */
export function visitProfile(accountId: string) {
	router.push(`/(app)/(tabs)/search/${accountId}`, { withAnchor: true });
}
