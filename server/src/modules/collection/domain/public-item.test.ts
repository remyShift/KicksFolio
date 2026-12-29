import { JORDAN } from '@/modules/collection/domain/item.fixtures';

import { toPublicItem } from './public-item';

it('shows neither the price paid nor the owner of an item', () => {
	const { id, condition, status, photos, estimatedValue, details } = JORDAN;

	expect(toPublicItem(JORDAN)).toEqual({
		id,
		condition,
		status,
		photos,
		estimatedValue,
		details,
	});
});

it('hides a field that nobody chose to show', () => {
	const item = { ...JORDAN, note: 'A gift from my ex' };

	expect(toPublicItem(item)).not.toHaveProperty('note');
});
