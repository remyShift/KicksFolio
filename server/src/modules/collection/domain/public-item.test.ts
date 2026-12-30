import { JORDAN } from '@/modules/collection/domain/item.fixtures';

import { toPublicItem } from './public-item';

it('shows neither the price paid, the note nor the owner of an item', () => {
	const { id, condition, status, photos, estimatedValue, details } = JORDAN;
	const item = { ...JORDAN, note: 'A gift from my ex' };

	expect(toPublicItem(item)).toEqual({
		id,
		condition,
		status,
		photos,
		estimatedValue,
		details,
	});
});

it('hides a field that nobody chose to show', () => {
	const item = { ...JORDAN, soldTo: 'My ex' };

	expect(toPublicItem(item)).not.toHaveProperty('soldTo');
});
