import type { SizeUnit } from '@/kernel/shoe-size';
import type { FoundReference } from '@/modules/catalog';

import {
	addItemSchema,
	type AddItemValues,
	initialValues,
} from './add-item-form';

const FOUND: FoundReference = {
	brand: { id: 1, name: 'Nike' },
	model: 'Test Runner 1',
	sku: 'TEST01-001',
	gender: 'women',
	description: 'Made up',
	imageUrl: 'https://images.test/runner.jpg',
	estimatedValue: 120,
};

const VALID: AddItemValues = {
	...initialValues(null),
	photos: [{ id: 'temp_1', uri: 'file:///side.jpg' }],
	model: 'Air Max 90',
	size: '9.5',
	condition: '8',
};

function check(
	values: Partial<AddItemValues>,
	unit: SizeUnit = 'US',
	found: FoundReference | null = null
) {
	return addItemSchema(unit, found).safeParse({ ...VALID, ...values });
}

const errorOf = (...args: Parameters<typeof check>) =>
	check(...args).error?.issues[0].message.replace(
		'collection.modal.form.errors.',
		''
	);

describe('addItemSchema', () => {
	it('turns what is typed into a draft', () => {
		const values = {
			brandId: '6',
			status: 'selling',
			size: '9,5',
			condition: '8.5',
			pricePaid: '99,90',
			description: ' <b>Bred</b> ',
			hasOriginalBox: true,
		} as const;

		expect(check(values).data).toEqual({
			brand: { id: 6, name: 'Jordan' },
			model: 'Air Max 90',
			description: 'Bred',
			size: { value: 9.5, unit: 'US' },
			isForWomen: false,
			condition: 8,
			status: 'selling',
			pricePaid: 99.9,
			hasOriginalBox: true,
			isDeadstock: false,
			pictures: ['file:///side.jpg'],
			found: null,
		});
	});

	it('accepts a brand the app does not know, and no price', () => {
		expect(check({ brandId: '', pricePaid: '' }).data).toMatchObject({
			brand: null,
			pricePaid: null,
		});
	});

	it.each([
		['images.required', { photos: [] }],
		['model.min', { model: 'A' }],
		['model.brandInModel', { model: 'Nike Air Max' }],
		['size.min', { size: '' }],
		['size.us', { size: '2' }],
		['size.us', { size: '16' }],
		['size.us', { size: 'a' }],
		['size.multiple', { size: '9.3' }],
		['condition.min', { condition: '' }],
		['condition.refine', { condition: '-1' }],
		['condition.refine', { condition: '11' }],
		['condition.refine', { condition: 'a' }],
		['price_paid.min', { pricePaid: '-50' }],
		['price_paid.min', { pricePaid: 'a' }],
	])('says %s for %j', (message, values) => {
		expect(errorOf(values)).toBe(message);
	});

	it('refuses a size out of the chart', () => {
		expect(errorOf({ size: '51' }, 'EU')).toBe('size.eu');
		expect(errorOf({ size: '41.5' }, 'EU')).toBe('size.unknown');
		expect(errorOf({ size: '3' })).toBeUndefined();
		expect(errorOf({ size: '3', isForWomen: true })).toBe('size.unknown');
		expect(errorOf({ size: '3' }, 'US', FOUND)).toBe('size.unknown');
	});
});

describe('initialValues', () => {
	it('starts from what the search found', () => {
		expect(initialValues(FOUND)).toMatchObject({
			photos: [{ uri: 'https://images.test/runner.jpg' }],
			model: 'Test Runner 1',
			brandId: '1',
			status: 'stocking',
			description: 'Made up',
		});
	});
});
