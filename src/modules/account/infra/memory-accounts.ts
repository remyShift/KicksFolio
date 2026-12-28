import {
	AccountError,
	type Accounts,
	type NewAccount,
} from '../domain/accounts';

type MemoryAccount = Pick<NewAccount, 'email' | 'password' | 'username'>;

const RESET_URL = 'kicksfolio://reset-password#';

/** For tests. `state` tells who is signed in and which emails got a link. */
export function createMemoryAccounts(existing: MemoryAccount[] = []) {
	const accounts = new Map(
		existing.map((account) => [account.email, { ...account }])
	);
	const state = {
		signedIn: null as string | null,
		created: [] as NewAccount[],
		resetLinks: [] as { email: string; url: string }[],
	};

	const isUsernameTaken = async (username: string) =>
		[...accounts.values()].some(
			(account) =>
				account.username.toLowerCase() === username.toLowerCase()
		);

	const adapter: Accounts = {
		isUsernameTaken,

		signIn: async (email, password) => {
			if (accounts.get(email)?.password !== password) {
				throw new AccountError('wrongCredentials');
			}
			state.signedIn = email;
		},

		signInWith: async (provider) => {
			state.signedIn = provider;
			return 'signedIn';
		},

		signUp: async (account) => {
			if (accounts.has(account.email)) {
				throw new AccountError('emailTaken');
			}
			if (await isUsernameTaken(account.username)) {
				throw new AccountError('usernameTaken');
			}
			accounts.set(account.email, { ...account });
			state.created.push(account);
			state.signedIn = account.email;
			return { isPictureSaved: true };
		},

		sendResetLink: async (email) => {
			if (!accounts.has(email)) return;
			state.resetLinks.push({ email, url: `${RESET_URL}${email}` });
		},

		readResetLink: (url) => {
			const key = url.startsWith(RESET_URL) && url.split('#')[1];
			return key ? { key } : { problem: 'invalid' };
		},

		resetPassword: async (key, password) => {
			const account = accounts.get(key);
			if (!account) throw new AccountError('linkExpired');
			if (account.password === password) {
				throw new AccountError('samePassword');
			}
			account.password = password;
		},
	};

	return Object.assign(adapter, { state });
}
