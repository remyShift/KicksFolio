import { toSearch } from './collector-search';

describe('toSearch', () => {
	it.each([
		['', null],
		['a', null],
		[' a ', null],
		['al', 'al'],
		[' alice ', 'alice'],
	])('reads "%s" as %s', (typed, expected) => {
		expect(toSearch(typed)).toBe(expected);
	});
});
