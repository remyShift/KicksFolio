import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

import moduleBoundaries from './lint/module-boundaries.js';
import rawColors from './lint/raw-colors.js';

export default tseslint.config(
	{
		files: ['src/**/*.{ts,tsx}'],
		extends: [
			tseslint.configs.recommended,
			reactHooks.configs.flat.recommended,
		],
		plugins: {
			kicksfolio: {
				rules: {
					boundaries: moduleBoundaries,
					'raw-colors': rawColors,
				},
			},
		},
		rules: {
			// See ARCHITECTURE.md.
			'kicksfolio/boundaries': 'error',
			'kicksfolio/raw-colors': 'error',
			'no-console': 'error',
			// How React Native loads an image that ships with the app.
			'@typescript-eslint/no-require-imports': [
				'error',
				{ allow: ['\\.(png|jpg|svg|gif|ttf)$'] },
			],
		},
	},
	{
		// A mock factory runs before the imports.
		files: ['src/__tests__/setup/**'],
		rules: { '@typescript-eslint/no-require-imports': 'off' },
	}
);
