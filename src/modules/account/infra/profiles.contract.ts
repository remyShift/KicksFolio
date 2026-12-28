import type { NewProfile, Profiles } from '../domain/profiles';

const ADA: NewProfile = { username: 'Ada_90', size: 42.5, sizeUnit: 'EU' };

/** What every adapter does. The ids are accounts without a profile. */
export function itBehavesLikeProfiles(
	setup: () => Promise<{ profiles: Profiles; ids: [string, string] }>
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
