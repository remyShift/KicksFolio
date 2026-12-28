import type { ItemDraft } from './new-item';

/** For tests. Set what the test is about. */
export function aDraft(overrides: Partial<ItemDraft> = {}): ItemDraft {
	return {
		brand: { id: 1, name: 'Nike' },
		model: 'Air Max 90',
		description: null,
		size: { value: 42, unit: 'EU' },
		isForWomen: false,
		condition: 9,
		status: 'rocking',
		pricePaid: null,
		hasOriginalBox: false,
		isDeadstock: false,
		typedSku: null,
		pictures: ['file:///side.jpg'],
		found: null,
		...overrides,
	};
}
