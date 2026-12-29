import { wants } from './notice';

describe('what someone wants to be told', () => {
	it('is everything until they choose', () => {
		expect(wants('item_added')).toBe(true);
		expect(wants('user_followed')).toBe(true);
	});

	it('is then what they chose', () => {
		const settings = { newItems: false, newFollowers: true };

		expect(wants('item_added', settings)).toBe(false);
		expect(wants('user_followed', settings)).toBe(true);
	});
});
