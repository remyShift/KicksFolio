import { router, useSegments } from 'expo-router';

/**
 * Back to the first screen of the tab that shows this profile. A link or a
 * notification may have opened it with nothing under it.
 */
export function useLeaveProfile() {
	const isInHome = useSegments().some((segment) => segment === '(home)');

	return () =>
		router.dismissTo(
			isInHome ? '/(app)/(tabs)/(home)' : '/(app)/(tabs)/search'
		);
}
