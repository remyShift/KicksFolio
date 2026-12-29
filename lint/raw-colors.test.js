import { Linter } from 'eslint';
import { existsSync } from 'node:fs';
import tseslint from 'typescript-eslint';

import { FILES_WITH_RAW_COLORS } from './files-with-raw-colors';
import rawColors, { findRawColor } from './raw-colors';

const LISTED = FILES_WITH_RAW_COLORS[0];

/** What the rule says of `code`, in a file that is not in the list. */
const lint = (code, file = 'src/ui/New.tsx') =>
	new Linter()
		.verify(
			code,
			{
				files: ['**/*.{ts,tsx}'],
				languageOptions: {
					parser: tseslint.parser,
					parserOptions: { ecmaFeatures: { jsx: true } },
				},
				plugins: { kicksfolio: { rules: { 'raw-colors': rawColors } } },
				rules: { 'kicksfolio/raw-colors': 'error' },
			},
			file
		)
		.map(({ message }) => message);

describe('raw colors', () => {
	it.each([
		['p-4 text-gray-900', 'text-gray-900'],
		['border-b-white', 'border-b-white'],
		['active:bg-black/50', 'bg-black'],
		['#F27329', '#F27329'],
		['#FF6B3580', '#FF6B3580'],
		['bg-[#fff]', '#fff'],
		['4px 6px 0px 0px #F27329', '#F27329'],
		['shadow-[4px_6px_0px_0px_#F27329]', '#F27329'],
		['linear-gradient(to right, #FF8E4C, #F27329)', '#FF8E4C'],
		['rgba(0, 0, 0, 0.5)', 'rgba('],
	])('finds the one of "%s"', (text, color) => {
		expect(findRawColor(text)).toBe(color);
	});

	it.each([
		['a color of the theme', 'bg-surface text-ink-muted bg-primary/10'],
		['a layout', 'flex-1 p-4 w-[49.5%] rounded-md'],
		['a sentence', 'The white pair, #12 of the list'],
		['no color', 'bg-transparent'],
	])('accepts %s', (_, text) => {
		expect(findRawColor(text)).toBeNull();
	});

	it('takes a name for a color only where one is expected', () => {
		expect(findRawColor('white', { isColor: true })).toBe('white');
		expect(findRawColor('white')).toBeNull();
	});

	it('lists only files that exist', () => {
		expect(
			FILES_WITH_RAW_COLORS.filter((file) => !existsSync(file))
		).toEqual([]);
	});

	it.each([
		['a class', '<View className="bg-white" />'],
		['a class of a template', '<View className={`p-2 ${on} bg-white`} />'],
		['a prop', '<Icon color="black" />'],
		['a choice in a prop', "<Icon color={isOn ? 'white' : other} />"],
		[
			'an object given to a prop',
			"<Switch trackColor={{ false: 'gray' }} />",
		],
		['a style', "const style = { backgroundColor: 'white' };"],
		['a variable', "const color = 'white';"],
		['a default', "const Item = ({ textColor = 'black' }) => textColor;"],
	])('refuses %s', (_, code) => {
		expect(lint(code)).toEqual([
			expect.stringMatching(/^Use a color of src\/ui\/theme\/tokens\.ts/),
		]);
	});

	it.each([
		['a color of the theme', '<View className="bg-surface" />'],
		['the name of something else', "const shoe = { model: 'white' };"],
		[
			'what a function of a color prop reads',
			"<Icon color={() => { return find('red'); }} />",
		],
	])('lets pass %s', (_, code) => {
		expect(lint(code)).toEqual([]);
	});

	it.each(['src/ui/theme/tokens.ts', 'src/ui/New.test.tsx', LISTED])(
		'lets %s write one',
		(file) => {
			expect(lint("const color = '#F27329';", file)).toEqual([]);
		}
	);

	it('asks to take off the list a file that has none left', () => {
		expect(lint('const size = 2;', LISTED)).toEqual([
			expect.stringMatching(/remove this file from/),
		]);
	});
});
