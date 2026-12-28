import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { AIR_MAX, anItem, JORDAN } from '../domain/item.fixtures';
import { createSupabaseItems } from './supabase-items';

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

		expect(await createSupabaseItems(client).ownedBy('me')).toEqual([
			JORDAN,
		]);
		const { pathname, searchParams } = requests[0].url;
		expect(pathname).toBe('/rest/v1/collections');
		expect(searchParams.get('user_id')).toBe('eq.me');
		expect(searchParams.get('order')).toBe('created_at.desc');
	});

	it('reads a row with as little as the table allows', async () => {
		const { client } = createFakeSupabase({ body: [barestRow] });

		expect(await createSupabaseItems(client).ownedBy('me')).toEqual([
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

		const [item] = await createSupabaseItems(client).ownedBy('me');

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
			createSupabaseItems(client).ownedBy('me')
		).rejects.toMatchObject({ message: 'refused' });
	});
});
