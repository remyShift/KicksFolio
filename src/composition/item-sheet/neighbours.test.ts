import { neighboursOf } from './neighbours';

const around = (entries: string[], current: string) =>
	neighboursOf(entries, (entry) => entry === current);

describe('neighboursOf', () => {
	it.each([
		['a', 'c', 'b'],
		['b', 'a', 'c'],
		['c', 'b', 'a'],
	])('loops around %s', (current, previous, next) => {
		expect(around(['a', 'b', 'c'], current)).toEqual({ previous, next });
	});

	it('stays on the only entry', () => {
		expect(around(['a'], 'a')).toEqual({ previous: 'a', next: 'a' });
	});

	it('has none out of the list', () => {
		expect(around(['a'], 'b')).toBeNull();
	});
});
