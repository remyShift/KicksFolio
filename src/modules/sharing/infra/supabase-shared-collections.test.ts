import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import {
	aSharedItem,
	EVERYTHING,
	GAZELLE,
	OWNER,
} from '../domain/shared-collection.fixtures';
import { createSupabaseSharedCollections } from './supabase-shared-collections';

const gazelleRow = {
	id: GAZELLE.id,
	sneaker_id: GAZELLE.details.reference.id,
	model: 'Gazelle',
	sku: '',
	gender: 'men',
	description: '',
	image: null,
	brand: { id: 2, name: 'Adidas' },
	size_eu: 42,
	size_us: 8.5,
	condition: 8,
	status_id: 1,
	images: [
		'{"id":"5d1e8a30-0000-4000-8000-000000000005","uri":"https://images.test/gazelle-side.jpg"}',
	],
	estimated_value: 0,
	og_box: false,
	ds: false,
};
const barestRow = {
	...gazelleRow,
	id: 'barest',
	gender: null,
	brand: null,
	status_id: null,
	images: null,
	estimated_value: null,
	og_box: null,
	ds: null,
};
const ownerRow = {
	id: OWNER.id,
	username: OWNER.username,
	profile_picture: OWNER.pictureUrl,
	instagram_username: OWNER.instagram,
	social_media_visibility: true,
};
const linkRow = {
	user_data: ownerRow,
	sneakers_data: [gazelleRow, barestRow],
	filters: { brands: [], sizes: [], conditions: [], statuses: [] },
};

const open = (body: unknown, status = 200) => {
	const { client, requests } = createFakeSupabase({ status, body });
	return {
		opened: createSupabaseSharedCollections(client).open('token'),
		requests,
	};
};

describe('Supabase shared collections', () => {
	it('opens a link', async () => {
		const { opened, requests } = open([linkRow]);

		expect(await opened).toEqual({
			owner: OWNER,
			items: [
				GAZELLE,
				aSharedItem({
					id: 'barest',
					details: {
						reference: {
							id: GAZELLE.details.reference.id,
							model: 'Gazelle',
						},
					},
				}),
			],
		});
		expect(requests).toHaveLength(1);
		expect(requests[0].url.pathname).toBe(
			'/rest/v1/rpc/get_shared_collection'
		);
		expect(requests[0].body).toEqual({ token: 'token' });
	});

	it.each([
		[{ brands: ['Adidas'] }, [GAZELLE.id]],
		[{ sizes: ['8.5'] }, [GAZELLE.id, 'barest']],
		[{ sizes: ['43'] }, []],
		[{ conditions: ['8'], statuses: [2] }, []],
		[{}, [GAZELLE.id, 'barest']],
		[null, [GAZELLE.id, 'barest']],
	])('shows what the filters %j keep', async (filters, ids) => {
		const { opened } = open([{ ...linkRow, filters }]);

		expect((await opened)?.items.map(({ id }) => id)).toEqual(ids);
	});

	it('shows an empty collection', async () => {
		const { opened } = open([{ ...linkRow, sneakers_data: null }]);

		expect((await opened)?.items).toEqual([]);
	});

	it('hides the Instagram account of an owner who keeps it private', async () => {
		const { opened } = open([
			{
				...linkRow,
				user_data: { ...ownerRow, social_media_visibility: false },
			},
		]);

		expect((await opened)?.owner.instagram).toBeNull();
	});

	it('opens nothing with an unknown link', async () => {
		expect(await open([]).opened).toBeNull();
	});

	it('fails when the backend refuses', async () => {
		await expect(
			open({ message: 'refused' }, 403).opened
		).rejects.toMatchObject({ message: 'refused' });
	});

	it('shares with a new link', async () => {
		const { client, requests } = createFakeSupabase({ status: 201 });

		const url = await createSupabaseSharedCollections(client).share('me', {
			...EVERYTHING,
			sizes: [42],
			statuses: ['selling'],
		});

		const body = requests[0].body as { share_token: string };
		expect(requests[0].url.pathname).toBe('/rest/v1/shared_collections');
		expect(body).toMatchObject({
			user_id: 'me',
			is_active: true,
			filters: {
				brands: [],
				sizes: ['42'],
				conditions: [],
				statuses: [2],
			},
		});
		expect(url).toBe(
			`https://share.kicksfolio.com/shared.html?token=${body.share_token}`
		);
	});
});
