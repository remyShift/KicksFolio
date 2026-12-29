import i18n from './i18n';

/** `titles.add` for each text, whatever its depth. */
const readKeys = (texts: object, parent = ''): string[] =>
	Object.entries(texts).flatMap(([name, text]) =>
		typeof text === 'string'
			? [parent + name]
			: readKeys(text, `${parent}${name}.`)
	);

const readTexts = (texts: object): string[] =>
	Object.values(texts).flatMap((text) =>
		typeof text === 'string' ? [text] : readTexts(text)
	);

describe('in French', () => {
	const texts = readTexts(i18n.getResourceBundle('fr', 'translation'));

	it('says "tu" everywhere', () => {
		const formal = texts.filter((text) =>
			/(?<!\p{L})(vous|votre|vos|(?!assez|chez)\p{L}+ez)(?!\p{L})/iu.test(
				text
			)
		);

		expect(formal).toEqual([]);
	});

	it('writes an order without a final s', () => {
		const misspelled = texts.filter((text) =>
			/(?<!\p{L})(ajoutes|entres|modifies|précharges|remplaces|scannes)(?!\p{L})/iu.test(
				text
			)
		);

		expect(misspelled).toEqual([]);
	});

	it('only offers a search by SKU, the one that works', () => {
		const { modal } = i18n.getResourceBundle(
			'fr',
			'translation'
		).collection;

		expect(modal.titles.skuStep).not.toMatch(/modèle/);
		expect(modal.descriptions.bySearch).not.toMatch(/modèle/);
	});
});

it('has every text in French and in English', () => {
	const [french, english] = ['fr', 'en'].map((language) =>
		readKeys(i18n.getResourceBundle(language, 'translation')).sort()
	);

	expect(french.length).toBeGreaterThan(0);
	expect(french).toEqual(english);
});
