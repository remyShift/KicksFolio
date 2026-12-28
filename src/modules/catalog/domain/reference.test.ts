import { isSameModel } from './reference';

describe('isSameModel', () => {
	it.each(['Air Max 90', 'air max 90', '  Air  MAX 90 '])(
		'reads "%s" as Air Max 90',
		(model) => {
			expect(isSameModel(model, 'Air Max 90')).toBe(true);
		}
	);

	it('tells two models apart', () => {
		expect(isSameModel('Air Max 90', 'Air Max 95')).toBe(false);
	});
});
