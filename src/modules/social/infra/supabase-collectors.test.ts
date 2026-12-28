import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { ALICE, BOB, GAZELLE } from '../domain/collector.fixtures';
import { createSupabaseCollectors } from './supabase-collectors';

const aliceRow = {
	id: ALICE.id,
	username: ALICE.username,
	profile_picture: ALICE.pictureUrl,
	instagram_username: ALICE.instagram,
	social_media_visibility: true,
};
const gazelleRow = {
	id: GAZELLE.id,
	created_at: GAZELLE.addedAt,
	size_eu: 42,
	size_us: 8.5,
	condition: 8,
	status_id: 1,
	images: [
		JSON.stringify({
			id: GAZELLE.photos[0].id,
			uri: GAZELLE.photos[0].url,
		}),
	],
	estimated_value: 0,
	og_box: false,
	ds: null,
	sneakers: {
		id: GAZELLE.details.reference.id,
		model: 'Gazelle',
		sku: '',
		gender: 'women',
		description: '',
		image: null,
		brands: { id: 2, name: 'Adidas' },
	},
};

function setup(...replies: Parameters<typeof createFakeSupabase>) {
	const { client, requests } = createFakeSupabase(...replies);
	return { collectors: createSupabaseCollectors(client), requests };
}

const refused = { status: 403, body: { message: 'refused' } };

describe('Supabase collectors', () => {
	describe('search', () => {
		const counts = [{ count: 0 }, { count: 0 }, { count: 0 }];

		it('asks for a page, and takes the wildcards as text', async () => {
			const { collectors, requests } = setup(
				{ body: [aliceRow] },
				...counts
			);

			expect(await collectors.search('me', 'al_%', 2)).toEqual({
				collectors: [ALICE],
				hasMore: false,
			});
			const { searchParams } = requests[0].url;
			expect(searchParams.get('username')).toBe('ilike.%al\\_\\%%');
			expect(searchParams.get('id')).toBe('neq.me');
			expect(searchParams.get('offset')).toBe('40');
			expect(searchParams.get('limit')).toBe('21');
		});

		it('tells that more follow without showing them', async () => {
			const rows = Array.from({ length: 21 }, (_, index) => ({
				...aliceRow,
				id: `${index}`,
			}));
			const { collectors } = setup({ body: rows });

			const page = await collectors.search('me', 'alice', 0);

			expect(page.collectors).toHaveLength(20);
			expect(page.hasMore).toBe(true);
		});
	});

	describe('find', () => {
		it('reads a profile and counts its follows', async () => {
			const { collectors, requests } = setup(
				{ body: [aliceRow] },
				{ count: 12 },
				{ count: 3 },
				{ count: 1 }
			);

			expect(await collectors.find('me', ALICE.id)).toEqual({
				...ALICE,
				followers: 12,
				following: 3,
				isFollowed: true,
			});
			const filters = requests
				.slice(1)
				.map(({ url: { searchParams } }) => [
					searchParams.get('follower_id'),
					searchParams.get('following_id'),
				]);
			expect(filters).toEqual([
				[null, `eq.${ALICE.id}`],
				[`eq.${ALICE.id}`, null],
				['eq.me', `eq.${ALICE.id}`],
			]);
		});

		it('leaves out an Instagram that is private', async () => {
			const { collectors } = setup(
				{ body: [{ ...aliceRow, social_media_visibility: false }] },
				{ count: 0 },
				{ count: 0 },
				{ count: 0 }
			);

			expect(await collectors.find('me', ALICE.id)).toEqual({
				...ALICE,
				instagram: null,
			});
		});

		it('tells nobody from a failure', async () => {
			expect(
				await setup({ body: [] }).collectors.find('me', 'nobody')
			).toBeNull();
			await expect(
				setup(refused).collectors.find('me', ALICE.id)
			).rejects.toMatchObject({ message: 'refused' });
		});
	});

	describe('itemsOf', () => {
		it('reads the items of a collector, without asking what they paid', async () => {
			const { collectors, requests } = setup({ body: [gazelleRow] });

			expect(await collectors.itemsOf(ALICE.id)).toEqual([GAZELLE]);
			const { searchParams } = requests[0].url;
			expect(searchParams.get('user_id')).toBe(`eq.${ALICE.id}`);
			expect(searchParams.get('select')).not.toMatch(/\*|price_paid/);
		});
	});

	describe('followedBy', () => {
		it('reads who I follow, then a glimpse of each collection', async () => {
			const { collectors, requests } = setup(
				{ body: [{ following_id: ALICE.id }] },
				{ body: [aliceRow] },
				{ body: [gazelleRow], count: 27 }
			);

			expect(await collectors.followedBy('me')).toEqual([
				{
					id: ALICE.id,
					username: ALICE.username,
					pictureUrl: ALICE.pictureUrl,
					itemCount: 27,
					latestItemAt: GAZELLE.addedAt,
					latestPictureUrls: [GAZELLE.photos[0].url],
				},
			]);
			expect(requests[2].url.searchParams.get('limit')).toBe('4');
		});

		it('stops there when I follow nobody', async () => {
			const { collectors, requests } = setup({ body: [] });

			expect(await collectors.followedBy('me')).toEqual([]);
			expect(requests).toHaveLength(1);
		});

		it('fails when the backend refuses', async () => {
			const { collectors } = setup(refused);

			await expect(collectors.followedBy('me')).rejects.toMatchObject({
				message: 'refused',
			});
		});
	});

	it('follows', async () => {
		const { collectors, requests } = setup({ status: 201 });

		await collectors.follow('me', BOB.id);

		expect(requests[0]).toMatchObject({
			method: 'POST',
			body: { follower_id: 'me', following_id: BOB.id },
		});
	});

	it('stops following that collector only', async () => {
		const { collectors, requests } = setup({ status: 204 });

		await collectors.unfollow('me', BOB.id);

		const [{ method, url }] = requests;
		expect(method).toBe('DELETE');
		expect(url.searchParams.get('follower_id')).toBe('eq.me');
		expect(url.searchParams.get('following_id')).toBe(`eq.${BOB.id}`);
	});
});
