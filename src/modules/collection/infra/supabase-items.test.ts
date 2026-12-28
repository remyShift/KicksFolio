import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { changeItem } from '../domain/changed-item';
import { AIR_MAX, anItem, JORDAN } from '../domain/item.fixtures';
import { toNewItem } from '../domain/new-item';
import { aDraft } from '../domain/new-item.fixtures';
import { createSupabaseItems } from './supabase-items';

const readPicture = async () => new ArrayBuffer(3);

const jordanRow = {
	id: JORDAN.id,
	user_id: 'me',
	created_at: JORDAN.addedAt,
	size_eu: 42,
	size_us: 8.5,
	condition: 9,
	status_id: 3,
	images: ['{"id":"side","uri":"https://images.test/jordan-side.jpg"}'],
	price_paid: 200,
	estimated_value: 250,
	og_box: false,
	ds: false,
	sneakers: {
		id: 'ref-jordan',
		model: 'Air Jordan 1',
		sku: '',
		gender: null,
		description: '',
		image: { id: 'picture', uri: 'https://images.test/jordan.png' },
		brands: { id: 6, name: 'Jordan' },
	},
};

const barestRow = {
	...jordanRow,
	images: null,
	price_paid: 0,
	estimated_value: null,
	status_id: null,
	og_box: null,
	ds: null,
	sneakers: { ...jordanRow.sneakers, image: null, brands: null },
};

describe('Supabase items', () => {
	it('lists my items', async () => {
		const { client, requests } = createFakeSupabase({ body: [jordanRow] });

		expect(
			await createSupabaseItems(client, readPicture).ownedBy('me')
		).toEqual([JORDAN]);
		const { pathname, searchParams } = requests[0].url;
		expect(pathname).toBe('/rest/v1/collections');
		expect(searchParams.get('user_id')).toBe('eq.me');
		expect(searchParams.get('order')).toBe('created_at.desc');
	});

	it('reads a row with as little as the table allows', async () => {
		const { client } = createFakeSupabase({ body: [barestRow] });

		expect(
			await createSupabaseItems(client, readPicture).ownedBy('me')
		).toEqual([
			anItem({
				...AIR_MAX,
				id: JORDAN.id,
				addedAt: JORDAN.addedAt,
				condition: 9,
				status: 'rocking',
				estimatedValue: null,
				details: {
					size: { EU: 42, US: 8.5 },
					reference: { id: 'ref-jordan', model: 'Air Jordan 1' },
				},
			}),
		]);
	});

	it('reads the three ways a photo was stored', async () => {
		const images = [
			'{"id":"a","uri":"a.jpg"}',
			'{"url":"b.jpg"}',
			'https://images.test/c.jpg',
		];
		const { client } = createFakeSupabase({
			body: [{ ...jordanRow, images }],
		});

		const [item] = await createSupabaseItems(client, readPicture).ownedBy(
			'me'
		);

		expect(item.photos).toEqual([
			{ id: 'a', url: 'a.jpg' },
			{ id: 'personal-1', url: 'b.jpg' },
			{ id: 'personal-2', url: 'https://images.test/c.jpg' },
		]);
	});

	it('fails when the backend refuses', async () => {
		const { client } = createFakeSupabase({
			status: 403,
			body: { message: 'refused' },
		});

		await expect(
			createSupabaseItems(client, readPicture).ownedBy('me')
		).rejects.toMatchObject({ message: 'refused' });
	});

	describe('add', () => {
		const draft = aDraft({
			found: {
				sku: 'CN8490-100',
				gender: 'men',
				imageUrl: 'https://images.test/found.png',
				estimatedValue: 120,
			},
			pictures: ['https://images.test/found.png', 'file:///side.jpg'],
		});
		const created = { body: { id: 'new' } };
		const stored = { body: { Key: 'stored' } };
		const withoutMatch = [{ body: [] }, { body: [] }];
		const known = { id: 'known', image: { uri: 'a.jpg' } };

		it('creates the reference and its picture, then the item and its photos', async () => {
			const { client, requests } = createFakeSupabase(
				...withoutMatch,
				{ body: { id: 'reference', image: null } },
				stored,
				{ status: 204 },
				created,
				stored,
				{ body: jordanRow }
			);

			const added = await createSupabaseItems(client, readPicture).add(
				'me',
				toNewItem(draft)
			);

			expect(added).toEqual(JORDAN);
			const [, , reference, picture, , item, photo, photos] = requests;
			expect(reference.url.pathname).toBe('/rest/v1/sneakers');
			expect(reference.body).toMatchObject({
				brand_id: 1,
				model: 'Air Max 90',
				sku: 'CN8490-100',
				gender: 'men',
			});
			expect(picture.url.pathname).toContain(
				'/sneakers-reference/reference/'
			);
			expect(item.url.pathname).toBe('/rest/v1/collections');
			expect(item.body).toMatchObject({
				user_id: 'me',
				sneaker_id: 'reference',
				size_eu: 42,
				size_us: 8.5,
				status_id: 1,
				estimated_value: 120,
			});
			expect(photo.url.pathname).toContain('/sneakers/me/new/');
			expect(photos.method).toBe('PATCH');
			expect(photos.body).toEqual({
				images: [
					{
						id: expect.stringMatching(/^me\/new\/.+\.jpg$/),
						uri: expect.stringContaining('/sneakers/me/new/'),
					},
				],
			});
		});

		it.each([
			['SKU', [{ body: [known] }]],
			['SKU, held twice', [{ body: [known, { ...known, id: 'other' }] }]],
			[
				'model',
				[
					{ body: [] },
					{
						body: [
							{ id: 'other', model: 'Air Max 95', image: null },
							{ ...known, model: 'AIR MAX  90' },
						],
					},
				],
			],
		])('uses the reference with the same %s', async (_, replies) => {
			const { client, requests } = createFakeSupabase(
				...replies,
				created,
				stored,
				{ body: jordanRow }
			);

			await createSupabaseItems(client, readPicture).add(
				'me',
				toNewItem(draft)
			);

			const item = requests.find(({ method }) => method === 'POST');
			expect(item?.body).toMatchObject({ sneaker_id: 'known' });
		});

		it('leaves no item behind when a photo cannot be saved', async () => {
			const { client, requests } = createFakeSupabase(
				{ body: [] },
				{ body: { id: 'reference', image: null } },
				created,
				{ status: 500, body: { message: 'storage is down' } },
				{ status: 204 },
				{ body: [] }
			);

			await expect(
				createSupabaseItems(client, readPicture).add(
					'me',
					toNewItem(aDraft())
				)
			).rejects.toMatchObject({ message: 'storage is down' });

			const removal = requests.find(({ method }) => method === 'DELETE');
			expect(removal?.url.searchParams.get('id')).toBe('eq.new');
		});

		it('waits for every photo before it cleans up', async () => {
			const { client, requests } = createFakeSupabase(
				{ body: [] },
				{ body: { id: 'reference', image: null } },
				created,
				stored,
				{ status: 204 },
				{ body: [] }
			);
			const read = jest
				.fn()
				.mockRejectedValueOnce(new Error('unreadable'))
				.mockImplementationOnce(async () => {
					await new Promise((resolve) => setTimeout(resolve, 20));
					return new ArrayBuffer(1);
				});

			await expect(
				createSupabaseItems(client, read).add(
					'me',
					toNewItem(aDraft({ pictures: ['broken', 'slow'] }))
				)
			).rejects.toThrow('unreadable');

			const steps = requests
				.map(({ method, url }) => `${method} ${url.pathname}`)
				.slice(3);
			expect(steps).toEqual([
				expect.stringMatching(/^POST .+\/me\/new\/.+-1\.jpg$/),
				'DELETE /rest/v1/collections',
				expect.stringMatching(/^POST .+\/list\/sneakers$/),
			]);
		});

		it('writes no SKU rather than an empty one, which is taken', async () => {
			const { client, requests } = createFakeSupabase(
				{ body: [] },
				{ body: { id: 'reference', image: null } },
				created,
				stored,
				{ body: jordanRow }
			);

			await createSupabaseItems(client, readPicture).add(
				'me',
				toNewItem(aDraft())
			);

			expect(requests[1].body).toMatchObject({ sku: null });
		});
	});

	describe('save', () => {
		const itsPhoto = 'https://backend.test/sneakers/me/jordan/side%20a.jpg';
		const jordan = {
			...JORDAN,
			photos: [{ id: 'side', url: itsPhoto }],
		};
		const sameModel = aDraft({
			brand: { id: 6, name: 'Jordan' },
			model: 'Air Jordan 1',
			pictures: [itsPhoto, 'file:///sole.jpg'],
		});
		const stored = { body: { Key: 'stored' } };

		it('sends the new photo only, then the row, then drops the photos taken away', async () => {
			const { client, requests } = createFakeSupabase(
				stored,
				{ body: jordanRow },
				{ body: [{ name: 'side a.jpg' }, { name: 'old.jpg' }] },
				{ body: [] }
			);

			const saved = await createSupabaseItems(client, readPicture).save(
				'me',
				changeItem(jordan, { ...sameModel, condition: 5 })
			);

			expect(saved).toEqual(JORDAN);
			const [photo, row, , dropped] = requests;
			expect(photo.url.pathname).toContain('/sneakers/me/jordan/');
			expect(row.method).toBe('PATCH');
			expect(row.url.pathname).toBe('/rest/v1/collections');
			expect(row.url.searchParams.get('id')).toBe('eq.jordan');
			expect(row.url.searchParams.get('user_id')).toBe('eq.me');
			expect(row.body).toMatchObject({
				sneaker_id: 'ref-jordan',
				condition: 5,
				price_paid: null,
				images: [
					{ id: 'side', uri: itsPhoto },
					{ uri: expect.stringContaining('/sneakers/me/jordan/') },
				],
			});
			expect(dropped.method).toBe('DELETE');
			expect(dropped.body).toEqual({ prefixes: ['me/jordan/old.jpg'] });
		});

		it('never writes to the reference it leaves', async () => {
			const { client, requests } = createFakeSupabase(
				{ body: [] },
				{ body: { id: 'other', image: null } },
				stored,
				stored,
				{ body: jordanRow },
				{ body: [] }
			);

			await createSupabaseItems(client, readPicture).save(
				'me',
				changeItem(jordan, { ...sameModel, model: 'Air Jordan 2' })
			);

			const references = requests.filter(
				({ url }) => url.pathname === '/rest/v1/sneakers'
			);
			expect(references.map(({ method }) => method)).toEqual([
				'GET',
				'POST',
			]);
			const row = requests.find(({ method }) => method === 'PATCH');
			expect(row?.body).toMatchObject({ sneaker_id: 'other' });
		});

		it('changes nothing when a photo cannot be saved', async () => {
			const { client, requests } = createFakeSupabase({
				status: 500,
				body: { message: 'storage is down' },
			});

			await expect(
				createSupabaseItems(client, readPicture).save(
					'me',
					changeItem(jordan, sameModel)
				)
			).rejects.toMatchObject({ message: 'storage is down' });
			expect(requests).toHaveLength(1);
		});
	});

	describe('remove', () => {
		it('removes my item, then its photos', async () => {
			const { client, requests } = createFakeSupabase(
				{ status: 204 },
				{ body: [{ name: 'side.jpg' }, { name: 'sole.jpg' }] },
				{ body: [] }
			);

			await createSupabaseItems(client, readPicture).remove(
				'me',
				'jordan'
			);

			const [item, list, photos] = requests;
			expect(item.method).toBe('DELETE');
			expect(item.url.pathname).toBe('/rest/v1/collections');
			expect(item.url.searchParams.get('id')).toBe('eq.jordan');
			expect(item.url.searchParams.get('user_id')).toBe('eq.me');
			expect(list.body).toMatchObject({ prefix: 'me/jordan' });
			expect(photos.method).toBe('DELETE');
			expect(photos.body).toEqual({
				prefixes: ['me/jordan/side.jpg', 'me/jordan/sole.jpg'],
			});
		});

		it('keeps the photos when the item could not be removed', async () => {
			const { client, requests } = createFakeSupabase({
				status: 403,
				body: { message: 'refused' },
			});

			await expect(
				createSupabaseItems(client, readPicture).remove('me', 'jordan')
			).rejects.toMatchObject({ message: 'refused' });
			expect(requests).toHaveLength(1);
		});

		it('succeeds even when the photos stay behind', async () => {
			const { client } = createFakeSupabase(
				{ status: 204 },
				{ status: 500, body: { message: 'storage is down' } }
			);

			await expect(
				createSupabaseItems(client, readPicture).remove('me', 'jordan')
			).resolves.toBeUndefined();
		});
	});
});
