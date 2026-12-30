import type { SizeUnit } from '@/kernel/shoe-size';
import type { Currency } from '@/platform/preferences/preferences';

import { anItem } from '../../domain/item.fixtures';
import { itemSchema, type ItemValues } from './item-schema';

const VALID: ItemValues = {
	photos: [{ id: 'temp_1', uri: 'file:///side.jpg' }],
	model: 'Air Max 90',
	sku: '',
	brandId: '',
	status: 'rocking',
	size: '9.5',
	condition: '8',
	pricePaid: '',
	note: '',
	hasOriginalBox: false,
	isDeadstock: false,
	isForWomen: false,
};

function check(
	values: Partial<ItemValues>,
	unit: SizeUnit = 'US',
	currency: Currency = 'USD'
) {
	return itemSchema({ unit, currency }, {}).safeParse({
		...VALID,
		...values,
	});
}

const errorOf = (...args: Parameters<typeof check>) =>
	check(...args).error?.issues[0].message.replace(
		'collection.modal.form.errors.',
		''
	);

describe('itemSchema', () => {
	it.each(['', '  '])('takes no note from "%s"', (note) => {
		expect(check({ note }).data?.note).toBeNull();
	});

	it('turns what is typed into a draft', () => {
		const values = {
			sku: ' cj5482-100 ',
			brandId: '6',
			status: 'selling',
			size: '9,5',
			condition: '8.5',
			pricePaid: '99,90',
			note: ' Bought <3 in Seoul ',
			hasOriginalBox: true,
		} as const;

		expect(check(values).data).toEqual({
			brand: { id: 6, name: 'Jordan' },
			model: 'Air Max 90',
			note: 'Bought <3 in Seoul',
			size: { value: 9.5, unit: 'US' },
			isForWomen: false,
			condition: 8,
			status: 'selling',
			pricePaid: 99.9,
			hasOriginalBox: true,
			isDeadstock: false,
			typedSku: 'CJ5482-100',
			pictures: ['file:///side.jpg'],
			found: null,
		});
	});

	it('reads the price paid in the chosen currency', () => {
		expect(check({ pricePaid: '150' }, 'US', 'EUR').data).toMatchObject({
			pricePaid: 176.47,
		});
	});

	it('accepts a brand the app does not know, and no price', () => {
		expect(check({ brandId: '', pricePaid: '' }).data).toMatchObject({
			brand: null,
			pricePaid: null,
		});
		expect(check({ pricePaid: ' ' }).data?.pricePaid).toBeNull();
	});

	it.each(['0', '0,00', ' 0 '])(
		'keeps %j as the price of a gift',
		(typed) => {
			expect(check({ pricePaid: typed }).data?.pricePaid).toBe(0);
			expect(
				check({ pricePaid: typed }, 'US', 'EUR').data?.pricePaid
			).toBe(0);
		}
	);

	it.each([
		['images.required', { photos: [] }],
		['model.min', { model: 'A' }],
		['model.brandInModel', { model: 'Nike Air Max' }],
		['model.sizeInModel', { model: 'Dunk Low 42 EU' }],
		['model.sizeInModel', { model: 'Dunk Low US 9' }],
		['sku.notFoundOptional', { sku: '?' }],
		['size.min', { size: '' }],
		['size.us', { size: '2' }],
		['size.us', { size: '17.5' }],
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
		expect(errorOf({ size: '41.5' }, 'EU')).toBeUndefined();
		expect(errorOf({ size: '3' })).toBeUndefined();
		expect(errorOf({ size: '17', isForWomen: true })).toBeUndefined();
		expect(errorOf({ size: '17' })).toBe('size.unknown');
		expect(errorOf({ size: '3', isForWomen: true })).toBe('size.unknown');
	});

	it('accepts the name that a search found, and refuses another like it', () => {
		const found = {
			brand: null,
			model: 'Bodega x New Balance 990 US 9',
			sku: null,
			gender: null,
			description: null,
			imageUrl: null,
			estimatedValue: null,
		};
		const errorsOf = (model: string) =>
			itemSchema({ unit: 'US', currency: 'USD' }, { found })
				.safeParse({ ...VALID, model })
				.error?.issues.map(({ path }) => path[0]);

		expect(errorsOf(found.model)).toBeUndefined();
		expect(errorsOf('Bodega x New Balance 991')).toEqual(['model']);
	});

	describe('for an item to change', () => {
		const item = anItem({
			details: {
				size: { EU: 35, US: 3 },
				reference: {
					model: 'Nike Dunk Low',
					gender: 'women',
					imageUrl: 'https://images.test/jordan.png',
				},
			},
		});
		const errorsOf = (values: Partial<ItemValues>) =>
			itemSchema({ unit: 'US', currency: 'USD' }, { item })
				.safeParse({
					...VALID,
					model: 'Nike Dunk Low',
					size: '3',
					isForWomen: true,
					...values,
				})
				.error?.issues.map(({ path }) => path[0]);

		it('accepts what it already has, even when nobody could add it', () => {
			expect(errorsOf({})).toBeUndefined();
			expect(errorsOf({ photos: [] })).toBeUndefined();
		});

		it('refuses the same for something new', () => {
			expect(errorsOf({ model: 'Nike Dunk High' })).toEqual(['model']);
			expect(errorsOf({ size: '3.5' })).toEqual(['size']);
		});

		it('asks for a photo when the model has no picture', () => {
			const { error } = itemSchema(
				{ unit: 'US', currency: 'USD' },
				{ item: anItem() }
			).safeParse({
				...VALID,
				photos: [],
			});

			expect(error?.issues[0].path).toEqual(['photos']);
		});
	});
});
