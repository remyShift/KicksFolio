import { type FollowedCollector, sortFeed } from './feed';

const added = (id: string, latestItemAt: string | null): FollowedCollector => ({
	id,
	username: id,
	pictureUrl: null,
	itemCount: latestItemAt ? 1 : 0,
	latestItemAt,
	latestPictureUrls: [],
});

const EMPTY = added('empty', null);
const ALSO_EMPTY = added('also-empty', null);
const JANUARY = added('january', '2026-01-31T23:30:00+00:00');
const FEBRUARY = added('february', '2026-02-01T00:15:00+01:00');
const MARCH = added('march', '2026-03-01T00:00:00+00:00');

describe('sortFeed', () => {
	it('puts whoever added an item last first, and empty collections last', () => {
		expect(sortFeed([EMPTY, JANUARY, MARCH])).toEqual([
			MARCH,
			JANUARY,
			EMPTY,
		]);
	});

	it('compares moments, not texts', () => {
		expect(sortFeed([FEBRUARY, JANUARY])).toEqual([JANUARY, FEBRUARY]);
	});

	it('leaves empty collections in their order', () => {
		expect(sortFeed([EMPTY, ALSO_EMPTY])).toEqual([EMPTY, ALSO_EMPTY]);
	});
});
