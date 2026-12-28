import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { createSupabaseProfiles } from './supabase-profiles';
import { SESSION, USER } from './supabase-session.fixtures';

const ROW = {
	email: USER.email,
	username: 'Ada_90',
	sneaker_size: 42.5,
	profile_picture: '',
	instagram_username: null,
	social_media_visibility: null,
};
const ADA = { username: 'Ada_90', size: 5, sizeUnit: 'US' } as const;
const duplicate = (column: string) => ({
	status: 409,
	body: { code: '23505', details: `Key (${column})=(x) already exists.` },
});

async function setup(...replies: Parameters<typeof createFakeSupabase>) {
	const { client, requests } = createFakeSupabase(
		{
			body: {
				...SESSION,
				user: { ...USER, user_metadata: { picture: 'google.png' } },
			},
		},
		...replies
	);
	await client.auth.signInWithPassword({ email: 'ada', password: 'x' });
	requests.length = 0;
	return { profiles: createSupabaseProfiles(client), requests };
}

describe('Supabase profiles', () => {
	it('reads mine', async () => {
		const { profiles, requests } = await setup({ body: [ROW] });

		expect(await profiles.mine('ada')).toEqual({
			id: 'ada',
			email: USER.email,
			username: 'Ada_90',
			size: 42.5,
			sizeUnit: 'EU',
			pictureUrl: null,
			instagram: null,
			isInstagramVisible: true,
		});
		expect(requests[0].url.searchParams.get('id')).toBe('eq.ada');
	});

	it('has none until the sign up is finished', async () => {
		const { profiles } = await setup({ body: [] });

		expect(await profiles.mine('ada')).toBeNull();
	});

	it('does not take a lost session for an unfinished sign up', async () => {
		const { client, requests } = createFakeSupabase({ body: [] });

		await expect(
			createSupabaseProfiles(client).mine('ada')
		).rejects.toThrow('No session');
		expect(requests).toHaveLength(0);
	});

	it('finishes the sign up, with the picture of Google', async () => {
		const { profiles, requests } = await setup({ status: 201 });

		await profiles.create('ada', ADA);

		expect(requests[0].body).toEqual({
			id: 'ada',
			email: USER.email,
			username: 'Ada_90',
			// The table refuses the small US sizes.
			sneaker_size: 37.5,
			profile_picture: 'google.png',
		});
	});

	it.each([
		['username', 'usernameTaken'],
		['email', 'emailTaken'],
	])('refuses a %s that is taken', async (column, refusal) => {
		const { profiles } = await setup(duplicate(column));

		await expect(profiles.create('ada', ADA)).rejects.toMatchObject({
			refusal,
		});
	});
});
