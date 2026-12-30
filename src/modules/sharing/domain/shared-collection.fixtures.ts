import type {
	SharedGarment,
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

// Ids and genders that a real database accepts, for the contract.
export const OWNER: SharedOwner = {
	id: 'owner',
	username: 'collector',
	pictureUrl: 'https://images.test/collector.png',
	instagram: 'collector.kicks',
};

export const DUNK = aSharedItem({
	id: '5d1e8a30-0000-4000-8000-000000000001',
	condition: 9,
	status: 'selling',
	estimatedValue: 120,
	details: {
		size: { EU: 43, US: 9.5 },
		reference: {
			id: '5d1e8a30-0000-4000-8000-000000000002',
			brand: { id: 1, name: 'Nike' },
			model: 'Dunk Low',
			gender: 'men',
			imageUrl: 'https://images.test/dunk.png',
		},
	},
});

export const GAZELLE = aSharedItem({
	id: '5d1e8a30-0000-4000-8000-000000000003',
	photos: [
		{
			id: '5d1e8a30-0000-4000-8000-000000000005',
			url: 'https://images.test/gazelle-side.jpg',
		},
	],
	details: {
		reference: {
			id: '5d1e8a30-0000-4000-8000-000000000004',
			brand: { id: 2, name: 'Adidas' },
			model: 'Gazelle',
			gender: 'men',
		},
	},
});

export const TEE: SharedGarment = {
	id: '5d1e8a30-0000-4000-8000-000000000006',
	type: 'top',
	// biome-ignore lint/plugin: the color of a garment, not of the screen.
	color: 'white',
	name: 'Box logo tee',
	brand: { name: 'Nike', isVerified: true },
	isUnbranded: false,
	size: 'L',
	hasTags: false,
	condition: 9,
	status: 'rocking',
	photos: [
		{
			id: '5d1e8a30-0000-4000-8000-000000000007',
			url: 'https://images.test/tee.jpg',
		},
	],
};

export const EVERYTHING: ShareFilters = {
	brands: [],
	sizes: [],
	conditions: [],
	statuses: [],
};
