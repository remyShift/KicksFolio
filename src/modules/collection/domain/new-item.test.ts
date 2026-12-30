import { toNewItem } from './new-item';
import { aDraft } from './new-item.fixtures';

const FOUND = {
	brand: { id: 1, name: 'Nike' },
	model: 'Air Max 90',
	sku: 'CN8490-100',
	gender: 'men',
	imageUrl: 'https://images.test/found.png',
	estimatedValue: 120,
	description: 'Made up',
} as const;

describe('toNewItem', () => {
	it('keeps what the owner says', () => {
		const draft = aDraft({
			note: 'Found in Seoul',
			pricePaid: 100,
			status: 'selling',
			isDeadstock: true,
		});

		expect(toNewItem(draft)).toEqual({
			condition: 9,
			status: 'selling',
			pricePaid: 100,
			estimatedValue: null,
			note: 'Found in Seoul',
			photos: ['file:///side.jpg'],
			details: {
				size: { EU: 42, US: 8.5 },
				hasOriginalBox: false,
				isDeadstock: true,
				reference: {
					brand: { id: 1, name: 'Nike' },
					model: 'Air Max 90',
					sku: null,
					gender: 'men',
					description: null,
					imageUrl: null,
				},
			},
		});
	});

	it.each([
		{ hasOriginalBox: true, isDeadstock: false },
		{ hasOriginalBox: false, isDeadstock: true },
	])('keeps the box and the deadstock apart: %j', (said) => {
		expect(toNewItem(aDraft(said)).details).toMatchObject(said);
	});

	it('converts the size for women when the owner says so', () => {
		const draft = aDraft({
			isForWomen: true,
			size: { value: 10, unit: 'US' },
		});

		expect(toNewItem(draft).details).toMatchObject({
			size: { EU: 42, US: 10 },
			reference: { gender: 'women' },
		});
	});

	it('refuses a size that does not exist', () => {
		const draft = aDraft({ size: { value: 17, unit: 'US' } });

		expect(() => toNewItem(draft)).toThrow('17 US');
	});

	it('gives the picture of the search to the reference, not to the item', () => {
		const draft = aDraft({
			found: FOUND,
			pictures: [FOUND.imageUrl, 'file:///side.jpg'],
		});

		expect(toNewItem(draft)).toMatchObject({
			estimatedValue: 120,
			photos: ['file:///side.jpg'],
			details: {
				reference: {
					sku: 'CN8490-100',
					imageUrl: FOUND.imageUrl,
					description: 'Made up',
				},
			},
		});
	});

	it('leaves the SKU and the description of the search when the owner says it is the other gender', () => {
		const draft = aDraft({ found: FOUND, isForWomen: true });

		expect(toNewItem(draft)).toMatchObject({
			estimatedValue: null,
			details: {
				reference: { sku: null, gender: 'women', description: null },
			},
		});
	});

	it.each([
		['another model', { model: 'Air Max 95' }, null],
		['another brand', { brand: { id: 2, name: 'Adidas' } }, null],
		['a corrected name', { model: 'Air Maxx 90' }, 'Made up'],
	])(
		'takes %s for what it is, and its description with it',
		(_, said, description) => {
			const draft = aDraft({ found: { ...FOUND, sku: null }, ...said });

			expect(toNewItem(draft).details.reference.description).toBe(
				description
			);
		}
	);

	it('knows the brand "Other" of a search, which the form leaves empty', () => {
		const found = { ...FOUND, brand: { id: 10, name: 'Other' } };

		expect(
			toNewItem(aDraft({ found, brand: null })).details.reference
				.description
		).toBe('Made up');
	});

	it('keeps the SKU of a search that gave no gender', () => {
		const draft = aDraft({
			found: { ...FOUND, gender: null },
			isForWomen: true,
		});

		expect(toNewItem(draft)).toMatchObject({
			estimatedValue: 120,
			details: { reference: { sku: 'CN8490-100', gender: 'women' } },
		});
	});

	it('forgets the picture of the search when the owner removed it', () => {
		const draft = aDraft({ found: FOUND });

		expect(toNewItem(draft).details.reference.imageUrl).toBeNull();
	});
});
