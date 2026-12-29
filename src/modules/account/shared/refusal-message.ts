import { failureMessage } from '@/platform/unreachable';

import { AccountError } from '../domain/accounts';

const MESSAGES: Record<AccountError['refusal'], string> = {
	wrongCredentials: 'auth.error.wrongCredentials',
	emailTaken: 'auth.form.email.error.exists',
	usernameTaken: 'auth.form.username.error.exists',
	passwordExpected: 'auth.error.passwordExpected',
	samePassword: 'auth.error.samePasswordAsOld',
	linkExpired: 'auth.error.resetLinkExpiredDescription',
};

/** The translation key for a refusal, or `fallback` for a failure. */
export const refusalMessage = (fallback: string) => (error: unknown) =>
	error instanceof AccountError
		? MESSAGES[error.refusal]
		: failureMessage(error, fallback);
