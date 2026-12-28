import type { Accounts, NewAccount } from '../domain/accounts';

export const ADA: NewAccount = {
	email: 'ada@example.com',
	password: 'Correct-horse-1',
	username: 'Ada_90',
	size: 42.5,
	sizeUnit: 'EU',
	pictureUri: null,
};

/** What every adapter does. `setup` starts without any account. */
export function itBehavesLikeAccounts(
	setup: () => Promise<{
		accounts: Omit<Accounts, 'signInWith'>;
		/** The link of the last email sent to this address, or null. */
		linkSentTo: (email: string) => Promise<string | null>;
	}>
) {
	it('signs in with the email and the password of the account', async () => {
		const { accounts } = await setup();
		await accounts.signUp(ADA);

		await accounts.signIn(ADA.email, ADA.password);
		await expect(
			accounts.signIn(ADA.email, 'Wrong-horse-1')
		).rejects.toMatchObject({ refusal: 'wrongCredentials' });
		await expect(
			accounts.signIn('bob@example.com', ADA.password)
		).rejects.toMatchObject({ refusal: 'wrongCredentials' });
	});

	it('refuses an email that has an account', async () => {
		const { accounts } = await setup();
		await accounts.signUp(ADA);

		await expect(
			accounts.signUp({ ...ADA, username: 'Bob' })
		).rejects.toMatchObject({ refusal: 'emailTaken' });
	});

	it('knows the usernames that are taken, whatever their case', async () => {
		const { accounts } = await setup();
		await accounts.signUp(ADA);

		expect(await accounts.isUsernameTaken('ada_90')).toBe(true);
		expect(await accounts.isUsernameTaken('Bob')).toBe(false);
	});

	it('changes the password with the link of the email', async () => {
		const { accounts, linkSentTo } = await setup();
		await accounts.signUp(ADA);

		await accounts.sendResetLink(ADA.email);
		const link = accounts.readResetLink(
			(await linkSentTo(ADA.email)) ?? ''
		);
		if (!('key' in link)) throw new Error(link.problem);
		await accounts.resetPassword(link.key, 'Another-horse-2');

		await accounts.signIn(ADA.email, 'Another-horse-2');
		await expect(
			accounts.signIn(ADA.email, ADA.password)
		).rejects.toMatchObject({ refusal: 'wrongCredentials' });
	});

	it('says nothing of an email without an account', async () => {
		const { accounts, linkSentTo } = await setup();

		await accounts.sendResetLink('nobody@example.com');

		expect(await linkSentTo('nobody@example.com')).toBeNull();
	});

	it('does not read a link that is not its own', async () => {
		const { accounts } = await setup();

		expect(accounts.readResetLink('kicksfolio://reset-password')).toEqual({
			problem: 'invalid',
		});
	});
}
