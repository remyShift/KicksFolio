/**
 * Picks the text that agrees with a count: French counts 0 as one. The plurals of
 * i18next need `Intl.PluralRules`, which the engine of the phone may not have.
 */
export function countForm(count: number, language: string): 'one' | 'many' {
	const isOne = language === 'fr' ? count < 2 : count === 1;
	return isOne ? 'one' : 'many';
}
