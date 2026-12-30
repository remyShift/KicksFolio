import { execFileSync } from 'node:child_process';

const NEEDS_A_PAID_ACCOUNT = [
	'aps-environment',
	'com.apple.developer.applesignin',
	'com.apple.developer.associated-domains',
];

type AppConfig = {
	scheme: string;
	ios: { bundleIdentifier: string; entitlements: object };
	updates: { enabled?: boolean };
};

/** What the native project is generated from, plugins included. */
function readConfig(variant: string): AppConfig {
	const config = execFileSync(
		'node_modules/.bin/expo',
		['config', '--type', 'introspect', '--json'],
		{
			encoding: 'utf8',
			env: {
				...process.env,
				APP_VARIANT: variant,
				EXPO_NO_TELEMETRY: '1',
			},
		}
	);
	return JSON.parse(config);
}

describe('the app', () => {
	const { ios, updates } = readConfig('');

	it('keeps its identifier, its three capabilities and its updates', () => {
		expect(ios.bundleIdentifier).toBe('app.kicksfolio');
		expect(Object.keys(ios.entitlements).sort()).toEqual(
			NEEDS_A_PAID_ACCOUNT
		);
		expect(updates.enabled).not.toBe(false);
	});
});

describe('the variant for a free Apple account', () => {
	const { ios, scheme, updates } = readConfig('free-account');

	it('asks for nothing that a free account cannot sign', () => {
		expect(ios.entitlements).toEqual({});
	});

	it('has its own identifier', () => {
		expect(ios.bundleIdentifier).toBe('app.kicksfolio.test');
	});

	it('never replaces itself with a published update', () => {
		expect(updates.enabled).toBe(false);
	});

	it('keeps the scheme, the only one that the server answers', () => {
		expect(scheme).toBe('kicksfolio');
	});
});

it('refuses a variant that does not exist', () => {
	expect(() => readConfig('free')).toThrow('Unknown APP_VARIANT: free');
});
