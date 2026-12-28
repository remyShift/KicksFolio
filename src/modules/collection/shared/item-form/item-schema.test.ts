import type { SizeUnit } from '@/kernel/shoe-size';
import type { FoundReference } from '@/modules/catalog';

import { anItem } from '../../domain/item.fixtures';
import { itemSchema, type ItemValues } from './item-schema';

const FOUND: FoundReference = {
	brand: { id: 1, name: 'Nike' },
	model: 'Test Runner 1',
	sku: 'TEST01-001',
	gender: 'women',
	description: 'Made up',
	imageUrl: 'https://images.test/runner.jpg',
	estimatedValue: 120,
};

const VALID: ItemValues = {
	photos: [{ id: 'temp_1', uri: 'file:///side.jpg' }],
	model: 'Air Max 90',
	brandId: '',
	status: 'rocking',
	size: '9.5',
	condition: '8',
	pricePaid: '',
	description: '',
	hasOriginalBox: false,
	isDeadstock: false,
	isForWomen: false,
};

function check(
	values: Partial<ItemValues>,
	unit: SizeUnit = 'US',
	found: FoundReference | null = null
) {
	return itemSchema(unit, { found }).safeParse({ ...VALID, ...values });
}

const errorOf = (...args: Parameters<typeof check>) =>
	check(...args).error?.issues[0].message.replace(
		'collection.modal.form.errors.',
		''
	);

describe('itemSchema', () => {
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

	describe('for an item to change', () => {
		const item = anItem({
			details: {
				size: { EU: 41.5, US: 8 },
				reference: {
					model: 'Jordan 1 Low',
					gender: 'women',
					imageUrl: 'https://images.test/jordan.png',
				},
			},
		});
		const errorsOf = (values: Partial<ItemValues>) =>
			itemSchema('EU', { item })
				.safeParse({
					...VALID,
					model: 'Jordan 1 Low',
					size: '41.5',
					isForWomen: true,
					...values,
				})
				.error?.issues.map(({ path }) => path[0]);

		it('accepts what it already has, even when nobody could add it', () => {
			expect(errorsOf({})).toBeUndefined();
			expect(errorsOf({ photos: [] })).toBeUndefined();
		});

		it('refuses the same for something new', () => {
			expect(errorsOf({ model: 'Jordan 1 High' })).toEqual(['model']);
			expect(errorsOf({ size: '43.5' })).toEqual(['size']);
			expect(errorsOf({ isForWomen: false })).toEqual(['size']);
		});

		it('asks for a photo when the model has no picture', () => {
			const { error } = itemSchema('US', { item: anItem() }).safeParse({
				...VALID,
				photos: [],
			});

			expect(error?.issues[0].path).toEqual(['photos']);
		});
	});
});
