import { changeItem, isAnotherModel } from './changed-item';
import { anItem } from './item.fixtures';
import { aDraft } from './new-item.fixtures';

const PHOTO = { id: 'side', url: 'https://images.test/side.jpg' };

const ITEM = anItem({
	id: 'air-max',
	addedAt: '2026-01-02T00:00:00Z',
	pricePaid: 100,
	estimatedValue: 90,
	photos: [PHOTO],
	details: {
		size: { EU: 42, US: 8.5 },
		reference: {
			id: 'ref-air-max',
			brand: { id: 1, name: 'Nike' },
			model: 'Air Max 90',
			sku: 'CN8490-100',
			gender: 'men',
			description: 'Infrared',
			imageUrl: 'https://images.test/air-max.png',
		},
	},
});

describe('changeItem', () => {
	it('changes what the owner says, and nothing else', () => {
		const draft = aDraft({
			condition: 4,
			status: 'selling',
			size: { value: 9, unit: 'US' },
			hasOriginalBox: true,
			pictures: [PHOTO.url, 'file:///sole.jpg'],
			description: 'Not read, the model has its own',
		});

		expect(changeItem(ITEM, draft)).toEqual({
			...ITEM,
			condition: 4,
			status: 'selling',
			pricePaid: null,
			photos: [PHOTO, 'file:///sole.jpg'],
			details: {
				...ITEM.details,
				size: { EU: 42.5, US: 9 },
				hasOriginalBox: true,
			},
		});
	});

	it('moves to another reference instead of changing the shared one', () => {
		const draft = aDraft({
			model: 'Air Max 95',
			description: 'Neon',
			pictures: [PHOTO.url],
		});

		const { photos, details } = changeItem(ITEM, draft);

		expect(details.reference).toEqual({
			brand: { id: 1, name: 'Nike' },
			model: 'Air Max 95',
			sku: null,
			gender: 'men',
			description: 'Neon',
			imageUrl: null,
		});
		expect(photos).toEqual(['https://images.test/air-max.png', PHOTO]);
	});

	it('gives the new reference nothing of the previous one', () => {
		const item = anItem({
			...ITEM,
			details: {
				reference: { model: 'Air Max 90', description: 'Infrared<br>' },
			},
		});

		const changed = changeItem(
			item,
			aDraft({ model: 'Air Max 95', description: 'Infrared' })
		);

		expect(changed.details.reference.description).toBeNull();
		expect(changed.estimatedValue).toBeNull();
	});

	it.each([
		{ hasOriginalBox: true, isDeadstock: false },
		{ hasOriginalBox: false, isDeadstock: true },
	])('changes the box and the deadstock apart: %j', (said) => {
		expect(changeItem(ITEM, aDraft(said)).details).toMatchObject(said);
	});

	it('reads the size again when the gender changes', () => {
		const draft = aDraft({
			isForWomen: true,
			size: { value: 8.5, unit: 'US' },
		});

		expect(changeItem(ITEM, draft).details).toMatchObject({
			size: { EU: 40, US: 8.5 },
			reference: { gender: 'women' },
		});
	});

	it('keeps a size that is not in the chart, but takes no other', () => {
		const item = anItem({
			...ITEM,
			details: { size: { EU: 50, US: 17 } },
		});
		const withSize = (value: number) =>
			changeItem(item, aDraft({ size: { value, unit: 'US' } }));

		expect(withSize(17).details.size).toEqual({ EU: 50, US: 17 });
		expect(() => withSize(16.5)).toThrow('16.5 US');
	});
});

describe('isAnotherModel', () => {
	const current = {
		brand: { id: 1, name: 'Nike' },
		model: 'Air Max 90',
		isForWomen: false,
	};

	it.each([
		['the same words', {}, false],
		['other capitals and spaces', { model: ' air  max 90' }, false],
		['another model', { model: 'Air Max 95' }, true],
		['another brand', { brand: { id: 2, name: 'Adidas' } }, true],
		['no brand', { brand: null }, true],
		['a model for women', { isForWomen: true }, true],
	])('compares the reference with %s', (_, change, expected) => {
		expect(isAnotherModel(ITEM, { ...current, ...change })).toBe(expected);
	});

	it('takes the brand "Other" and an unknown gender for what they are', () => {
		const item = anItem({
			details: {
				reference: { brand: { id: 10, name: 'Other' }, model: 'XT-6' },
			},
		});

		expect(
			isAnotherModel(item, {
				brand: null,
				model: 'XT-6',
				isForWomen: false,
			})
		).toBe(false);
	});
});
