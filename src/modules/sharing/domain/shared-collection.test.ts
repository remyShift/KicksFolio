import {
	keepShared,
	type SharedGarment,
	type ShareFilters,
} from './shared-collection';
import {
	aSharedItem,
	DUNK,
	EVERYTHING,
	GAZELLE,
	OWNER,
	TEE,
} from './shared-collection.fixtures';

const UNKNOWN_BRAND = aSharedItem({ id: 'unknown-brand', condition: 3 });
const ALL = [DUNK, GAZELLE, UNKNOWN_BRAND];

const open = (filters: Partial<ShareFilters>) =>
	keepShared(
		{ owner: OWNER, items: ALL, clothes: [TEE] },
		{ ...EVERYTHING, ...filters }
	);

describe('a link', () => {
	it('shows only the clothes when it chooses only them', () => {
		const { items, clothes } = open({ kinds: ['clothes'] });

		expect(items).toEqual([]);
		expect(clothes).toEqual([TEE]);
	});
});

describe('the clothes of a link', () => {
	const NO_NAME = {
		...TEE,
		id: 'no-name',
		brand: null,
		condition: 3,
		status: null,
	};

	it.each<[string, Partial<ShareFilters>, SharedGarment[]]>([
		['one brand', { brands: ['Nike'] }, [TEE]],
		['a condition', { conditions: [3] }, [NO_NAME]],
		['a status', { statuses: ['rocking'] }, [TEE]],
		[
			'any size, since the sizes of a link are those of shoes',
			{ sizes: [42] },
			[TEE, NO_NAME],
		],
	])('keeps %s', (_, filters, expected) => {
		const { clothes } = keepShared(
			{ owner: OWNER, items: [], clothes: [TEE, NO_NAME] },
			{ ...EVERYTHING, kinds: ['clothes'], ...filters }
		);

		expect(clothes).toEqual(expected);
	});
});

describe('the sneakers of a link', () => {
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
		expect(open(filters).items).toEqual(expected);
	});
});
