import type { Garment } from '@/modules/collection/domain/garment';

import { toPublicGarment } from './public-garment';

const PUBLIC = {
	id: 'tee',
	type: 'top',
	color: 'white',
	name: 'Box logo tee',
	brand: { name: 'Nike', isVerified: true },
	isUnbranded: false,
	size: 'L',
	hasTags: true,
	condition: 9,
	status: 'rocking',
	photos: [],
} as const;

const TEE: Garment = {
	...PUBLIC,
	photos: [],
	addedAt: '2026-01-01T00:00:00Z',
	pricePaid: 80,
	note: 'A gift from my ex',
};

it('shows neither the price paid nor the note of a garment, nor when it was added', () => {
	expect(toPublicGarment(TEE)).toEqual(PUBLIC);
});

it('hides a field that nobody chose to show', () => {
	const garment = { ...TEE, soldTo: 'My ex' };

	expect(toPublicGarment(garment)).not.toHaveProperty('soldTo');
});
