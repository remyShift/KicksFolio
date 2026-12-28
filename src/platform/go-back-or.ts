import { type Href, router } from 'expo-router';

/** Goes back, or to a given screen when a link opened this one. */
export function goBackOr(fallback: Href) {
	if (router.canGoBack()) router.back();
	else router.replace(fallback);
}
