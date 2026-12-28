import { pictureUrls, totalValue } from './item';
import { AIR_MAX, anItem, JORDAN, PEGASUS } from './item.fixtures';

describe('pictureUrls', () => {
	it('puts the picture of the reference before my photos', () => {
		expect(pictureUrls(JORDAN)).toEqual([
			'https://images.test/jordan.png',
			'https://images.test/jordan-side.jpg',
		]);
	});

	it('gives my photos when the reference has no picture', () => {
		const item = anItem({ photos: [{ id: '1', url: 'mine.jpg' }] });

		expect(pictureUrls(item)).toEqual(['mine.jpg']);
		expect(pictureUrls(anItem())).toEqual([]);
	});
});

describe('totalValue', () => {
	it('adds the estimated values, not the prices paid', () => {
		expect(totalValue([JORDAN, AIR_MAX, PEGASUS])).toBe(340);
		expect(totalValue([])).toBe(0);
	});
});
