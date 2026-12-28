import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

import moduleBoundaries from './lint/module-boundaries.js';

// Folders of the target architecture, see ARCHITECTURE.md.
const NEW_CODE = [
	'modules',
	'kernel',
	'composition',
	'ui',
	'platform',
	'support',
].map((folder) => `src/${folder}/**/*.{ts,tsx}`);

export default tseslint.config(
	{
		files: ['src/**/*.{ts,tsx}'],
		languageOptions: { parser: tseslint.parser },
		linterOptions: { reportUnusedDisableDirectives: 'off' },
		plugins: { kicksfolio: { rules: { boundaries: moduleBoundaries } } },
		rules: { 'kicksfolio/boundaries': 'error' },
	},
	{
		files: NEW_CODE,
		extends: [
			tseslint.configs.recommended,
			reactHooks.configs.flat.recommended,
		],
		rules: {
			'no-console': 'error',
			// How React Native loads an image that ships with the app.
			'@typescript-eslint/no-require-imports': [
				'error',
				{ allow: ['\\.(png|jpg|svg|gif)$'] },
			],
		},
	}
);
