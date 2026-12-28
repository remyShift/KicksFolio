import { toStoredSize } from './stored-size';

describe('toStoredSize', () => {
	it.each([
		[42.5, 'EU', 42.5],
		[9.5, 'US', 9.5],
		[5, 'US', 37.5],
		[49, 'EU', 14.5],
	] as const)('stores %s %s as %s', (size, unit, stored) => {
		expect(toStoredSize(size, unit)).toBe(stored);
	});
});
