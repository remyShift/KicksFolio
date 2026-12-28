import type { SizeUnit } from '@/kernel/shoe-size';

type Refusal =
	| 'wrongCredentials'
	| 'emailTaken'
	| 'usernameTaken'
	/** Its address has an account with a password, that nobody confirmed. */
	| 'passwordExpected'
	| 'samePassword'
	| 'linkExpired';

/** The backend answered no, for a reason its user can act on. */
export class AccountError extends Error {
	constructor(readonly refusal: Refusal) {
		super(`Refused: ${refusal}`);
	}
}

export type NewAccount = {
	email: string;
	password: string;
	username: string;
	size: number;
	sizeUnit: SizeUnit;
	/** On the device. */
	pictureUri: string | null;
};

/** What the link of a reset email holds. Only the adapter reads the key. */
export type ResetLink = { key: string } | { problem: 'expired' | 'invalid' };

export type Provider = 'google' | 'apple';

/** How someone gets into their account. Throws an `AccountError` when refused. */
export type Accounts = {
	signIn: (email: string, password: string) => Promise<void>;
	/** Opens the account too the first time, without a profile. */
	signInWith: (provider: Provider) => Promise<'signedIn' | 'cancelled'>;
	/** Signs in too. The account exists even if its picture is not saved. */
	signUp: (account: NewAccount) => Promise<{ isPictureSaved: boolean }>;
	isUsernameTaken: (username: string) => Promise<boolean>;
	/** Never tells whether the email has an account. */
	sendResetLink: (email: string) => Promise<void>;
	readResetLink: (url: string) => ResetLink;
	/** Does not sign in. */
	resetPassword: (key: string, password: string) => Promise<void>;
};
