const plugin = require('tailwindcss/plugin');

const { fonts, palettes } = require('./src/ui/theme/tokens');

const mapValues = (object, change) =>
	Object.fromEntries(
		Object.entries(object).map(([name, value]) => [
			name,
			change(value, name),
		])
	);

/** '#F27329' to '242 115 41', which Tailwind can give an opacity. */
const toChannels = (hex) =>
	[1, 3, 5]
		.map((start) => parseInt(hex.slice(start, start + 2), 16))
		.join(' ');

const toVariables = (palette) =>
	Object.fromEntries(
		Object.entries(palette).map(([name, hex]) => [
			`--color-${name}`,
			toChannels(hex),
		])
	);

/** @type {import('tailwindcss').Config} */
module.exports = {
	content: ['./src/styles/global.css', './src/**/*.{js,jsx,ts,tsx}'],
	presets: [require('nativewind/preset')],
	theme: {
		// In place of those of Tailwind, not next to them.
		colors: {
			transparent: 'transparent',
			current: 'currentColor',
			...mapValues(
				palettes.light,
				(_, name) => `rgb(var(--color-${name}) / <alpha-value>)`
			),
		},
		extend: {
			fontFamily: mapValues(fonts, (file) => [file, 'sans-serif']),
		},
	},
	plugins: [
		plugin(({ addBase }) =>
			addBase({
				':root': toVariables(palettes.light),
				'@media (prefers-color-scheme: dark)': {
					':root': toVariables(palettes.dark),
				},
			})
		),
	],
};
