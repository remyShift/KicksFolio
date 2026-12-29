import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';

/** Push, its sign in, and links that open the app: Apple signs them for a paid account only. */
const PAID_ENTITLEMENTS = [
	'aps-environment',
	'com.apple.developer.applesignin',
	'com.apple.developer.associated-domains',
];

/** `app.json` describes the app. `APP_VARIANT` builds another one from it. */
export default function readAppConfig({ config }: ConfigContext): ExpoConfig {
	const app = config as ExpoConfig;
	const variant = process.env.APP_VARIANT;
	if (!variant) return app;
	if (variant === 'free-account') return forFreeAccount(app);
	throw new Error(`Unknown APP_VARIANT: ${variant}`);
}

function forFreeAccount(app: ExpoConfig): ExpoConfig {
	return withoutPaidEntitlements({
		...app,
		ios: { ...app.ios, bundleIdentifier: 'app.kicksfolio.test' },
		// A published update would replace the code under test.
		updates: { ...app.updates, enabled: false },
	});
}

/**
 * Leaving a plugin out is not enough: Expo runs the one of Apple sign in as soon as
 * its package is installed. Added before the plugins, this one runs after them.
 */
const withoutPaidEntitlements = (app: ExpoConfig) =>
	withEntitlementsPlist(app, (native) => {
		for (const entitlement of PAID_ENTITLEMENTS) {
			delete native.modResults[entitlement];
		}
		return native;
	});
