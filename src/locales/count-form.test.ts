import { countForm } from './count-form';

describe('countForm', () => {
	it.each([
		['fr', 0, 'one'],
		['fr', 1, 'one'],
		['fr', 2, 'many'],
		['en', 0, 'many'],
		['en', 1, 'one'],
		['en', 2, 'many'],
	] as const)('in %s, %d takes the form for %s', (language, count, form) => {
		expect(countForm(count, language)).toBe(form);
	});
});
