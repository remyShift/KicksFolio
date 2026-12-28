type Text = { subject: string; text: string };

const RESET_PASSWORD = {
	en: (url: string): Text => ({
		subject: 'Choose a new password',
		text: `Open this link on your phone to choose a new password for KicksFolio. It works for one hour.\n\n${url}\n\nYou did not ask for it? Ignore this email: your password stays the same.`,
	}),
	fr: (url: string): Text => ({
		subject: 'Choisissez un nouveau mot de passe',
		text: `Ouvrez ce lien sur votre téléphone pour choisir un nouveau mot de passe KicksFolio. Il marche pendant une heure.\n\n${url}\n\nVous n’avez rien demandé ? Ignorez cet email : votre mot de passe ne change pas.`,
	}),
};

const CONFIRM_ADDRESS = {
	en: (url: string): Text => ({
		subject: 'Confirm your email address',
		text: `Open this link to confirm that this address is yours. It works for one hour.\n\n${url}\n\nYou did not create a KicksFolio account? Ignore this email.`,
	}),
	fr: (url: string): Text => ({
		subject: 'Confirmez votre adresse email',
		text: `Ouvrez ce lien pour confirmer que cette adresse est la vôtre. Il marche pendant une heure.\n\n${url}\n\nVous n’avez pas créé de compte KicksFolio ? Ignorez cet email.`,
	}),
};

/** The phone sends its languages with each request, the preferred one first. */
const languageOf = (request?: Request) =>
	request?.headers.get('accept-language')?.toLowerCase().startsWith('fr')
		? 'fr'
		: 'en';

export const resetPasswordEmail = (url: string, request?: Request) =>
	RESET_PASSWORD[languageOf(request)](url);

export const confirmAddressEmail = (url: string, request?: Request) =>
	CONFIRM_ADDRESS[languageOf(request)](url);
