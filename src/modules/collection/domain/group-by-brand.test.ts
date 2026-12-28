import type { Reference } from '@/modules/catalog/domain/reference';

import { groupByBrand } from './group-by-brand';
import { AIR_MAX, anItem, JORDAN, PEGASUS } from './item.fixtures';

const referenceOf = (item: { details: { reference: Reference } }) =>
	item.details.reference;

describe('groupByBrand', () => {
	it('keeps the order of the entries', () => {
		expect(groupByBrand([AIR_MAX, JORDAN, PEGASUS], referenceOf)).toEqual([
			{ brand: 'Nike', entries: [AIR_MAX, PEGASUS] },
			{ brand: 'Jordan', entries: [JORDAN] },
		]);
	});

	it('ignores case and spaces around the name', () => {
		const other = anItem({
			details: { reference: { brand: { id: 1, name: ' NIKE ' } } },
		});

		expect(groupByBrand([AIR_MAX, other], referenceOf)).toEqual([
			{ brand: 'Nike', entries: [AIR_MAX, other] },
		]);
	});

	it('groups the entries without a brand', () => {
		const unknown = anItem();

		expect(groupByBrand([unknown], referenceOf)).toEqual([
			{ brand: null, entries: [unknown] },
		]);
	});
});
