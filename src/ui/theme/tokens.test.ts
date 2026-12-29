import { palettes } from './tokens';

const luminance = (hex: string) => {
	const [red, green, blue] = [1, 3, 5].map((start) => {
		const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
		return channel <= 0.04045
			? channel / 12.92
			: ((channel + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrast = (one: string, other: string) => {
	const [dark, light] = [luminance(one), luminance(other)].sort(
		(a, b) => a - b
	);
	return (light + 0.05) / (dark + 0.05);
};

describe('palettes', () => {
	it('names the same colors in light and in dark', () => {
		expect(Object.keys(palettes.dark)).toEqual(Object.keys(palettes.light));
	});

	it.each(Object.entries(palettes))(
		'writes every %s color with six digits, as the Tailwind config reads it',
		(_, palette) => {
			for (const hex of Object.values(palette)) {
				expect(hex).toMatch(/^#[0-9A-F]{6}$/);
			}
		}
	);

	// 3 is what WCAG AA asks of a button.
	it.each(Object.entries(palettes))(
		'sets the Apple button apart from what is behind it in %s',
		(_, palette) => {
			expect(contrast(palette.apple, palette.background)).toBeGreaterThan(
				3
			);
			expect(
				contrast(palette['on-apple'], palette.apple)
			).toBeGreaterThan(4.5);
		}
	);

	// The buttons under a swiped row.
	it.each(['danger', 'info'] as const)(
		'keeps the white text on %s as readable in dark as in light',
		(name) => {
			const { light, dark } = palettes;
			expect(
				contrast(dark['on-primary'], dark[name])
			).toBeGreaterThanOrEqual(
				contrast(light['on-primary'], light[name])
			);
			// 3 is what WCAG AA asks of an icon.
			expect(contrast(dark[name], dark.surface)).toBeGreaterThan(3);
		}
	);

	// The red that fills a button is too light for a text on the background.
	it.each(Object.entries(palettes))(
		'has a red for the texts that reads better than the one of the buttons in %s',
		(_, palette) => {
			const onBackground = (color: string) =>
				contrast(color, palette.background);
			expect(onBackground(palette['danger-ink'])).toBeGreaterThan(4);
			expect(onBackground(palette['danger-ink'])).toBeGreaterThanOrEqual(
				onBackground(palette.danger)
			);
		}
	);

	// 4.5 is what WCAG AA asks of a text.
	it.each(['ink', 'ink-soft', 'ink-muted'] as const)(
		'keeps %s readable in dark',
		(name) => {
			const { dark } = palettes;
			for (const behind of [
				dark.background,
				dark.surface,
				dark['surface-muted'],
			]) {
				expect(contrast(dark[name], behind)).toBeGreaterThan(4.5);
			}
		}
	);
});
