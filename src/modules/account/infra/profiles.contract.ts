import type { NewProfile, Profiles } from '../domain/profiles';

const ADA: NewProfile = { username: 'Ada_90', size: 42.5, sizeUnit: 'EU' };

/** The end of a sign up. The ids are accounts without a profile. */
export function itFinishesSignUps(
	setup: () => Promise<{
		profiles: Omit<Profiles, 'change' | 'remove'>;
		ids: [string, string];
	}>
) {
	it('has no profile until the sign up is finished', async () => {
		const {
			profiles,
			ids: [ada],
		} = await setup();
		expect(await profiles.mine(ada)).toBeNull();

		await profiles.create(ada, ADA);

		expect(await profiles.mine(ada)).toMatchObject({ ...ADA, id: ada });
	});

	it('refuses a username that is taken', async () => {
		const {
			profiles,
			ids: [ada, bob],
		} = await setup();
		await profiles.create(ada, ADA);

		await expect(profiles.create(bob, ADA)).rejects.toMatchObject({
			refusal: 'usernameTaken',
		});
		expect(await profiles.mine(bob)).toBeNull();
	});
}

/** What a complete adapter does. */
export function itBehavesLikeProfiles(
	setup: () => Promise<{ profiles: Profiles; ids: [string, string] }>
) {
	itFinishesSignUps(setup);

	it('changes what is given, and nothing else', async () => {
		const {
			profiles,
			ids: [ada],
		} = await setup();
		await profiles.create(ada, ADA);

		await profiles.change(ada, { instagram: 'ada.kicks' });
		await profiles.change(ada, { size: 40, sizeUnit: 'EU' });

		expect(await profiles.mine(ada)).toMatchObject({
			username: 'Ada_90',
			size: 40,
			instagram: 'ada.kicks',
			isInstagramVisible: true,
		});

		await profiles.change(ada, {
			instagram: null,
			isInstagramVisible: false,
		});

		expect(await profiles.mine(ada)).toMatchObject({
			instagram: null,
			isInstagramVisible: false,
		});
	});

	it('refuses to change to the username of someone else', async () => {
		const {
			profiles,
			ids: [ada, bob],
		} = await setup();
		await profiles.create(ada, ADA);
		await profiles.create(bob, { ...ADA, username: 'Bob_06' });

		await expect(
			profiles.change(bob, { username: 'Ada_90' })
		).rejects.toMatchObject({ refusal: 'usernameTaken' });
		await profiles.change(bob, { username: 'Bob_06' });
	});

	it('leaves nothing of a removed profile', async () => {
		const {
			profiles,
			ids: [ada, bob],
		} = await setup();
		await profiles.create(ada, ADA);

		await profiles.remove(ada);

		// The username is free again. Ada has no session left to read hers.
		await profiles.create(bob, ADA);
	});
}
