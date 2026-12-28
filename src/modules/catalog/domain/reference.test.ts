import { isSameModel } from './reference';

describe('isSameModel', () => {
	it.each(['Air Max 90', 'air max 90', '  Air  MAX 90 '])(
		'reads "%s" as Air Max 90',
		(model) => {
			expect(isSameModel(model, 'Air Max 90')).toBe(true);
		}
	);

	it('reads the apostrophe of a phone as a plain one', () => {
		expect(isSameModel('Air Force 1 ’07', "Air Force 1 '07")).toBe(true);
		expect(isSameModel('Air Force 1 ‘07', "Air Force 1 '07")).toBe(true);
	});

	it('tells two models apart', () => {
		expect(isSameModel('Air Max 90', 'Air Max 95')).toBe(false);
	});
});
