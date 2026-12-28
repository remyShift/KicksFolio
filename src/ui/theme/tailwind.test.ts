import resolveConfig from 'tailwindcss/resolveConfig';

import config from '../../../tailwind.config';
import { fonts, palettes } from './tokens';

const { theme } = resolveConfig(config);

/** What the plugin of the config puts at the root of the app. */
function readVariables(): Record<string, string> {
	const addBase = jest.fn();
	const [variables] = config.plugins as unknown as [
		{ handler: (api: { addBase: jest.Mock }) => void },
	];
	variables.handler({ addBase });
	return addBase.mock.calls[0][0][':root'];
}

describe('Tailwind config', () => {
	it.each(Object.keys(palettes.light))(
		'reads %s from a variable that the app is given',
		(name) => {
			expect(theme.colors).toHaveProperty(
				[name],
				`rgb(var(--color-${name}) / <alpha-value>)`
			);
			expect(readVariables()).toHaveProperty([`--color-${name}`]);
		}
	);

	it('gives a color as channels, for Tailwind to set its opacity', () => {
		expect(readVariables()).toMatchObject({
			'--color-primary': '242 115 41',
			'--color-overlay': '0 0 0',
		});
	});

	it.each(Object.entries(fonts))('makes a class of %s', (name, file) => {
		expect(theme.fontFamily).toHaveProperty([name], [file, 'sans-serif']);
	});
});
