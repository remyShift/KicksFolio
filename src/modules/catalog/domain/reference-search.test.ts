import { normalizeSku } from './reference-search';

describe('normalizeSku', () => {
	it('ignores case and spaces around, keeps the dash', () => {
		expect(normalizeSku(' cj5482-100 ')).toBe('CJ5482-100');
		expect(normalizeSku('  ')).toBe('');
	});
});
