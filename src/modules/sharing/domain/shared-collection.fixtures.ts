import type {
	SharedItem,
	SharedOwner,
	ShareFilters,
} from './shared-collection';

type Overrides = Partial<Omit<SharedItem, 'details'>> & {
	details?: Partial<Omit<SharedItem['details'], 'reference'>> & {
		reference?: Partial<SharedItem['details']['reference']>;
	};
};

/** For tests. Set what the test is about. */
export function aSharedItem({
	details = {},
	...overrides
}: Overrides = {}): SharedItem {
	const { reference, ...rest } = details;

	return {
		id: 'item',
		condition: 8,
		status: 'rocking',
		photos: [],
		estimatedValue: null,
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

export const OWNER: SharedOwner = {
	id: 'owner',
	username: 'collector',
	pictureUrl: 'https://images.test/collector.png',
	instagram: 'collector.kicks',
};

export const DUNK = aSharedItem({
	id: 'dunk',
	condition: 9,
	status: 'selling',
	estimatedValue: 120,
	details: {
		size: { EU: 43, US: 9.5 },
		reference: {
			id: 'ref-dunk',
			brand: { id: 1, name: 'Nike' },
			model: 'Dunk Low',
			imageUrl: 'https://images.test/dunk.png',
		},
	},
});

export const GAZELLE = aSharedItem({
	id: 'gazelle',
	photos: [{ id: 'side', url: 'https://images.test/gazelle-side.jpg' }],
	details: {
		reference: {
			id: 'ref-gazelle',
			brand: { id: 2, name: 'Adidas' },
			model: 'Gazelle',
		},
	},
});

export const EVERYTHING: ShareFilters = {
	brands: [],
	sizes: [],
	conditions: [],
	statuses: [],
};
