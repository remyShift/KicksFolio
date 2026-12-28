import { existsSync } from 'node:fs';

import { FILES_WITH_RAW_COLORS } from './files-with-raw-colors';
import { findRawColor } from './raw-colors';

describe('raw colors', () => {
	it.each([
		['p-4 text-gray-900', 'text-gray-900'],
		['border-b-white', 'border-b-white'],
		['active:bg-black/50', 'bg-black'],
		['#F27329', '#F27329'],
		['#FF6B3580', '#FF6B3580'],
		['bg-[#fff]', '[#fff]'],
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
});
