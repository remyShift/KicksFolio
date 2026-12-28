import { toNewItem } from './new-item';
import { aDraft } from './new-item.fixtures';

const FOUND = {
	sku: 'CN8490-100',
	gender: 'women',
	imageUrl: 'https://images.test/found.png',
	estimatedValue: 120,
} as const;

describe('toNewItem', () => {
	it('keeps what the owner says', () => {
		const draft = aDraft({
			description: 'Infrared',
			pricePaid: 100,
			status: 'selling',
			isDeadstock: true,
		});

		expect(toNewItem(draft)).toEqual({
			condition: 9,
			status: 'selling',
			pricePaid: 100,
			estimatedValue: null,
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
					description: 'Infrared',
					imageUrl: null,
				},
			},
		});
	});

	it.each([
		['the owner', { isForWomen: true, found: null }],
		['the search', { isForWomen: false, found: FOUND }],
	])('converts the size for women when %s says so', (_, who) => {
		const draft = aDraft({ ...who, size: { value: 10, unit: 'US' } });

		expect(toNewItem(draft).details).toMatchObject({
			size: { EU: 42, US: 10 },
			reference: { gender: 'women' },
		});
	});

	it('refuses a size that does not exist', () => {
		const draft = aDraft({ size: { value: 41.5, unit: 'EU' } });

		expect(() => toNewItem(draft)).toThrow('41.5 EU');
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
				reference: { sku: 'CN8490-100', imageUrl: FOUND.imageUrl },
			},
		});
	});

	it('forgets the picture of the search when the owner removed it', () => {
		const draft = aDraft({ found: FOUND });

		expect(toNewItem(draft).details.reference.imageUrl).toBeNull();
	});
});
