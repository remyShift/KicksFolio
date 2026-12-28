import { keepShared, type ShareFilters } from './shared-collection';
import {
	aSharedItem,
	DUNK,
	EVERYTHING,
	GAZELLE,
} from './shared-collection.fixtures';

const UNKNOWN_BRAND = aSharedItem({ id: 'unknown-brand', condition: 3 });
const ALL = [DUNK, GAZELLE, UNKNOWN_BRAND];

describe('keepShared', () => {
	it.each<[string, Partial<ShareFilters>, typeof ALL]>([
		['everything without a filter', {}, ALL],
		['one brand', { brands: ['Nike'] }, [DUNK]],
		['several brands', { brands: ['Nike', 'Adidas'] }, [DUNK, GAZELLE]],
		['an EU size', { sizes: [43] }, [DUNK]],
		['a US size', { sizes: [8.5] }, [GAZELLE, UNKNOWN_BRAND]],
		['a condition', { conditions: [3] }, [UNKNOWN_BRAND]],
		['a status', { statuses: ['selling'] }, [DUNK]],
		['two criteria', { brands: ['Nike'], sizes: [42] }, []],
	])('keeps %s', (_, filters, expected) => {
		expect(keepShared(ALL, { ...EVERYTHING, ...filters })).toEqual(
			expected
		);
	});
});
