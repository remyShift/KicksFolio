import { follow, staysOpen } from './swipe';

describe('swiping a row', () => {
	it.each([
		['a closed row to the left', 0, -40, -40],
		['a closed row no further than its buttons', 0, -300, -168],
		['a closed row nowhere to the right', 0, 40, 0],
		['an open row from where it is', -168, 20, -148],
		['an open row back to closed', -168, 300, 0],
	])('moves %s', (_, start, moved, position) => {
		expect(follow(start, moved, 168)).toBe(position);
	});

	it.each([
		['past the middle', -90, 0, true],
		['before the middle', -80, 0, false],
		['with a quick swipe to the left', -20, -600, true],
		['with a quick swipe to the right', -150, 600, false],
	])('ends open or closed when let go %s', (_, position, speed, isOpen) => {
		expect(staysOpen(position, speed, 168)).toBe(isOpen);
	});
});
