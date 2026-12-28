export type Language = 'en' | 'fr';

/** Phones and browsers send their languages with each request, the preferred one first. */
export const languageFrom = (
	acceptLanguage: string | null | undefined
): Language => (acceptLanguage?.toLowerCase().startsWith('fr') ? 'fr' : 'en');
