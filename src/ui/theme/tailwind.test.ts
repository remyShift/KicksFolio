import resolveConfig from 'tailwindcss/resolveConfig';

import config from '../../../tailwind.config';
import { fonts, palettes } from './tokens';

const { theme } = resolveConfig(config);

type Theme = keyof typeof palettes;

const IN_THE_DARK = '@media (prefers-color-scheme: dark)';

/** What the plugin of the config puts at the root of the app. */
function readVariables(theme: Theme): Record<string, string> {
	const addBase = jest.fn();
	const [variables] = config.plugins as unknown as [
		{ handler: (api: { addBase: jest.Mock }) => void },
	];
	variables.handler({ addBase });
	const [styles] = addBase.mock.calls[0];
	return (theme === 'dark' ? styles[IN_THE_DARK] : styles)[':root'];
}

describe('Tailwind config', () => {
	it.each(Object.keys(palettes.light))(
		'reads %s from a variable that the app is given',
		(name) => {
			expect(theme.colors).toHaveProperty(
				[name],
				`rgb(var(--color-${name}) / <alpha-value>)`
			);
			for (const theme of ['light', 'dark'] as const) {
				expect(readVariables(theme)).toHaveProperty([
					`--color-${name}`,
				]);
			}
		}
	);

	it('gives a color as channels, for Tailwind to set its opacity', () => {
		expect(readVariables('light')).toMatchObject({
			'--color-primary': '242 115 41',
			'--color-overlay': '0 0 0',
		});
	});

	it('changes the colors with the theme of the phone', () => {
		expect(readVariables('light')).toHaveProperty(
			['--color-ink'],
			'17 24 39'
		);
		expect(readVariables('dark')).toHaveProperty(
			['--color-ink'],
			'245 239 234'
		);
	});

	it('has no other color, so that a screen cannot miss the theme', () => {
		expect(Object.keys(theme.colors).sort()).toEqual(
			['current', 'transparent', ...Object.keys(palettes.light)].sort()
		);
	});

	it.each(Object.entries(fonts))('makes a class of %s', (name, file) => {
		expect(theme.fontFamily).toHaveProperty([name], [file, 'sans-serif']);
	});
});
