import type { Item } from './item';
import {
	filterItems,
	filterOptions,
	type ItemFilters,
	sortItems,
	type SortKey,
	toggleSort,
} from './item-list';
import { AIR_MAX, anItem, JORDAN, PEGASUS } from './item.fixtures';

const ALL = [JORDAN, PEGASUS, AIR_MAX];
const ids = (items: Item[]) => items.map((item) => item.id);

describe('filterItems', () => {
	it.each<[string, ItemFilters, string[]]>([
		['nothing', {}, ['jordan', 'pegasus', 'air-max']],
		['a brand', { brand: 'Nike' }, ['pegasus', 'air-max']],
		['a size', { size: 42 }, ['jordan']],
		['a condition', { condition: 7 }, ['air-max']],
		['a status', { status: 'selling' }, ['pegasus']],
		['two criteria', { brand: 'Nike', condition: 10 }, ['pegasus']],
		['no match', { brand: 'Jordan', status: 'rocking' }, []],
	])('filters on %s', (_, filters, expected) => {
		expect(ids(filterItems(ALL, filters, 'EU'))).toEqual(expected);
	});

	it('reads the size in the unit on display', () => {
		expect(ids(filterItems(ALL, { size: 11 }, 'US'))).toEqual(['pegasus']);
		expect(filterItems(ALL, { size: 11 }, 'EU')).toEqual([]);
	});
});

describe('sortItems', () => {
	/** In the order of no key, or its test would pass without sorting. */
	const UNSORTED = [AIR_MAX, PEGASUS, JORDAN];

	it.each<[SortKey, string[]]>([
		['name', ['jordan', 'air-max', 'pegasus']],
		['brand', ['jordan', 'air-max', 'pegasus']],
		['size', ['pegasus', 'jordan', 'air-max']],
		['condition', ['air-max', 'jordan', 'pegasus']],
		['value', ['pegasus', 'air-max', 'jordan']],
	])('sorts by %s', (key, expected) => {
		const sorted = sortItems(UNSORTED, { key, descending: false }, 'EU');

		expect(ids(sorted)).toEqual(expected);
	});

	it('reverses the order', () => {
		const sorted = sortItems(ALL, { key: 'size', descending: true }, 'US');

		expect(ids(sorted)).toEqual(['pegasus', 'air-max', 'jordan']);
	});

	it('leaves the original list alone', () => {
		sortItems(ALL, { key: 'value', descending: false }, 'EU');

		expect(ids(ALL)).toEqual(['jordan', 'pegasus', 'air-max']);
	});
});

describe('toggleSort', () => {
	it('starts ascending, then reverses on the same key', () => {
		const once = toggleSort({ key: 'name', descending: true }, 'size');
		const twice = toggleSort(once, 'size');

		expect(once).toEqual({ key: 'size', descending: false });
		expect(twice).toEqual({ key: 'size', descending: true });
		expect(toggleSort(twice, 'size').descending).toBe(false);
	});
});

describe('filterOptions', () => {
	it('gives each value once, in a readable order', () => {
		expect(filterOptions(ALL, 'EU')).toEqual({
			brand: ['Jordan', 'Nike'],
			size: [41, 42, 43],
			condition: [10, 9, 7],
			status: ['rocking', 'selling', 'stocking'],
		});
		expect(filterOptions(ALL, 'US').size).toEqual([8.5, 9.5, 11]);
	});

	it('leaves out what is unknown', () => {
		const unknown = anItem({
			condition: 0,
			details: { size: { EU: 0, US: 0 } },
		});

		expect(filterOptions([unknown], 'EU')).toEqual({
			brand: [],
			size: [],
			condition: [],
			status: ['rocking'],
		});
	});
});
