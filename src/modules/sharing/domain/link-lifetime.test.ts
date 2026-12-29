import { DEFAULT_LIFETIME, expiryOf } from './link-lifetime';

const NOW = new Date('2026-12-29T10:00:00Z');

describe('the lifetime of a link', () => {
	it.each([
		['day', '2026-12-30T10:00:00Z'],
		['week', '2027-01-05T10:00:00Z'],
		['month', '2027-01-28T10:00:00Z'],
	] as const)('ends after a %s', (lifetime, end) => {
		expect(expiryOf(lifetime, NOW)).toEqual(new Date(end));
	});

	it('never ends when it is permanent', () => {
		expect(expiryOf('permanent', NOW)).toBeNull();
	});

	it('is a week unless its owner chooses another', () => {
		expect(DEFAULT_LIFETIME).toBe('week');
	});
});
