import i18n from './i18n';

/** `titles.add` for each text, whatever its depth. */
const readKeys = (texts: object, parent = ''): string[] =>
	Object.entries(texts).flatMap(([name, text]) =>
		typeof text === 'string'
			? [parent + name]
			: readKeys(text, `${parent}${name}.`)
	);

it('has every text in French and in English', () => {
	const [french, english] = ['fr', 'en'].map((language) =>
		readKeys(i18n.getResourceBundle(language, 'translation')).sort()
	);

	expect(french.length).toBeGreaterThan(0);
	expect(french).toEqual(english);
});
