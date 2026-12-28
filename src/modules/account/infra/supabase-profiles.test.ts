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
const readPicture = async () => new ArrayBuffer(3);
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
	return {
		profiles: createSupabaseProfiles(client, readPicture),
		client,
		requests,
	};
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
			createSupabaseProfiles(client, readPicture).mine('ada')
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

	it('changes only the columns of what is given', async () => {
		const { profiles, requests } = await setup({ status: 204 });

		await profiles.change('ada', { instagram: null });

		expect(requests).toHaveLength(1);
		expect(requests[0].url.searchParams.get('id')).toBe('eq.ada');
		expect(requests[0].body).toEqual({ instagram_username: null });
	});

	it('refuses to change to a username that is taken', async () => {
		const { profiles } = await setup(duplicate('username'));

		await expect(
			profiles.change('ada', { username: 'Bob_06' })
		).rejects.toMatchObject({ refusal: 'usernameTaken' });
	});

	describe('a new picture', () => {
		const OLD =
			'https://backend.test/storage/v1/object/public/profiles/ada/1.jpg';
		const SAVED = { body: { Key: 'profiles/ada/2.jpg' } };
		const change = { pictureUri: 'file:///me.jpg' };
		const withPicture = (profile_picture: string) => ({
			body: [{ ...ROW, profile_picture }],
		});

		it('takes the place of the old one, which is removed last', async () => {
			const { profiles, requests } = await setup(
				withPicture(OLD),
				SAVED,
				{ status: 204 },
				{ body: [] }
			);

			await profiles.change('ada', change);

			expect(requests.map(({ method }) => method)).toEqual([
				'GET',
				'POST',
				'PATCH',
				'DELETE',
			]);
			expect(requests[1].url.pathname).toMatch(
				/\/object\/profiles\/ada\/\d+\.jpg$/
			);
			expect(requests[2].body).toEqual({
				profile_picture: expect.stringContaining('/profiles/ada/'),
			});
			expect(requests[3].body).toEqual({ prefixes: ['ada/1.jpg'] });
		});

		it('is saved even if the old one stays', async () => {
			const { profiles } = await setup(
				withPicture(OLD),
				SAVED,
				{ status: 204 },
				{ status: 500, body: { message: 'down' } }
			);

			await expect(profiles.change('ada', change)).resolves.not.toThrow();
		});

		it('leaves the picture of Google alone', async () => {
			const { profiles, requests } = await setup(
				withPicture('https://google.test/ada.png'),
				SAVED,
				{ status: 204 }
			);

			await profiles.change('ada', change);

			expect(requests).toHaveLength(3);
		});
	});

	describe('removing', () => {
		const DONE = { status: 204 };
		const NO_FILES = { body: [] };
		const ONE_FILE = { body: [{ id: 'file', name: 'loose.jpg' }] };
		const calls = (requests: { method: string; url: URL }[]) =>
			requests.map(({ method, url }) => `${method} ${url.pathname}`);

		it('removes the account, then the files in every folder, and signs out', async () => {
			const { profiles, client, requests } = await setup(
				{
					body: [
						{ id: 'file', name: 'loose.jpg' },
						{ id: null, name: 'pair-1' },
					],
				},
				{ body: [{ id: 'file', name: 'left.jpg' }] },
				NO_FILES,
				DONE,
				{ body: [] },
				DONE,
				{ body: [] },
				DONE
			);

			await profiles.remove('ada');

			expect(calls(requests)).toEqual([
				'POST /storage/v1/object/list/sneakers',
				'POST /storage/v1/object/list/sneakers',
				'POST /storage/v1/object/list/profiles',
				'DELETE /rest/v1/users',
				'GET /rest/v1/users',
				'POST /rest/v1/rpc/delete_user_account',
				'DELETE /storage/v1/object/sneakers',
				'POST /auth/v1/logout',
			]);
			expect(requests[1].body).toMatchObject({ prefix: 'ada/pair-1' });
			expect(requests[5].body).toEqual({ user_id: 'ada' });
			expect(requests[6].body).toEqual({
				prefixes: ['ada/loose.jpg', 'ada/pair-1/left.jpg'],
			});
			const { data } = await client.auth.getSession();
			expect(data.session).toBeNull();
		});

		it('keeps the files of an account that could not be removed', async () => {
			const { profiles, requests } = await setup(
				ONE_FILE,
				NO_FILES,
				DONE,
				{ body: [] },
				{ status: 409, body: { code: '23503', message: 'refused' } }
			);

			await expect(profiles.remove('ada')).rejects.toMatchObject({
				message: 'refused',
			});
			expect(calls(requests)).not.toContain(
				'DELETE /storage/v1/object/sneakers'
			);
		});

		it('stops when the profile is still there', async () => {
			const { profiles, requests } = await setup(
				ONE_FILE,
				NO_FILES,
				DONE,
				{ body: [ROW] }
			);

			await expect(profiles.remove('ada')).rejects.toThrow('not deleted');
			expect(requests).toHaveLength(4);
		});

		it('signs out even when files are left behind', async () => {
			const { profiles, client } = await setup(
				ONE_FILE,
				NO_FILES,
				DONE,
				{ body: [] },
				DONE,
				{ status: 403, body: { message: 'refused' } },
				DONE
			);

			await profiles.remove('ada');

			const { data } = await client.auth.getSession();
			expect(data.session).toBeNull();
		});
	});
});
