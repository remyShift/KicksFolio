import type { Item, SneakerDetails } from './item';

type Overrides = Partial<Omit<Item, 'details'>> & {
	details?: Partial<Omit<SneakerDetails, 'reference'>> & {
		reference?: Partial<SneakerDetails['reference']>;
	};
};

/** For tests. Set what the test is about. */
export function anItem({ details = {}, ...overrides }: Overrides = {}): Item {
	const { reference, ...rest } = details;

	return {
		id: 'item',
		ownerId: 'me',
		addedAt: '2026-01-01T00:00:00Z',
		condition: 8,
		status: 'rocking',
		photos: [],
		pricePaid: null,
		estimatedValue: null,
		note: null,
		...overrides,
		details: {
			size: { EU: 42, US: 8.5 },
			hasOriginalBox: false,
			isDeadstock: false,
			...rest,
			reference: {
				id: 'reference',
				brand: null,
				model: 'Unnamed',
				sku: null,
				gender: null,
				description: null,
				imageUrl: null,
				...reference,
			},
		},
	};
}

export const JORDAN = anItem({
	id: 'jordan',
	addedAt: '2026-01-03T00:00:00Z',
	condition: 9,
	status: 'stocking',
	pricePaid: 200,
	estimatedValue: 250,
	photos: [{ id: 'side', url: 'https://images.test/jordan-side.jpg' }],
	details: {
		size: { EU: 42, US: 8.5 },
		reference: {
			id: 'ref-jordan',
			brand: { id: 6, name: 'Jordan' },
			model: 'Air Jordan 1',
			imageUrl: 'https://images.test/jordan.png',
		},
	},
});

export const AIR_MAX = anItem({
	id: 'air-max',
	addedAt: '2026-01-02T00:00:00Z',
	condition: 7,
	status: 'rocking',
	estimatedValue: 90,
	details: {
		size: { EU: 43, US: 9.5 },
		reference: {
			id: 'ref-air-max',
			brand: { id: 1, name: 'Nike' },
			model: 'Air Max 90',
		},
	},
});

export const PEGASUS = anItem({
	id: 'pegasus',
	addedAt: '2026-01-01T00:00:00Z',
	condition: 10,
	status: 'selling',
	details: {
		size: { EU: 41, US: 11 },
		reference: {
			id: 'ref-pegasus',
			brand: { id: 1, name: 'Nike' },
			model: 'Pegasus 40',
		},
	},
});
