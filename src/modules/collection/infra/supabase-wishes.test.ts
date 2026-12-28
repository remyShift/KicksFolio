import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { createSupabaseWishes } from './supabase-wishes';
import { KAYANO, SAMBA } from './wish-repository.contract';

function setup(...replies: Parameters<typeof createFakeSupabase>) {
	const { client, requests } = createFakeSupabase(...replies);
	return { wishes: createSupabaseWishes(client), requests };
}

const sambaRow = {
	id: SAMBA.id,
	model: SAMBA.model,
	sku: SAMBA.sku,
	gender: 'men',
	description: SAMBA.description,
	image: { id: 'image', uri: SAMBA.imageUrl },
	brands: SAMBA.brand,
};
const kayanoRow = {
	id: KAYANO.id,
	model: KAYANO.model,
	sku: '',
	gender: 'women',
	description: null,
	image: null,
	brands: KAYANO.brand,
};

describe('Supabase wishes', () => {
	it('lists my wishes in their order, as references', async () => {
		const { wishes, requests } = setup(
			{
				body: [
					{ sneaker_id: KAYANO.id, created_at: '2026-02-02' },
					{ sneaker_id: SAMBA.id, created_at: '2026-01-01' },
				],
			},
			{ body: [sambaRow, kayanoRow] }
		);

		expect(await wishes.list('me')).toEqual([
			{ reference: KAYANO, addedAt: '2026-02-02' },
			{ reference: SAMBA, addedAt: '2026-01-01' },
		]);
		expect(requests[0].url.pathname).toBe('/rest/v1/wishlists');
		expect(requests[0].url.searchParams.get('user_id')).toBe('eq.me');
		expect(requests[0].url.searchParams.get('order')).toBe(
			'created_at.desc'
		);
	});

	it('reads a reference that has neither brand nor gender', async () => {
		const { wishes } = setup(
			{ body: [{ sneaker_id: KAYANO.id, created_at: '2026-02-02' }] },
			{ body: [{ ...kayanoRow, brands: null, gender: null }] }
		);

		const [wish] = await wishes.list('me');
		expect(wish.reference).toEqual({
			...KAYANO,
			brand: null,
			gender: null,
		});
	});

	it('leaves out a wish whose reference is gone', async () => {
		const { wishes } = setup(
			{
				body: [
					{ sneaker_id: 'gone', created_at: '2026-02-02' },
					{ sneaker_id: SAMBA.id, created_at: '2026-01-01' },
				],
			},
			{ body: [sambaRow] }
		);

		expect(await wishes.list('me')).toHaveLength(1);
	});

	it('reads no reference when there is no wish', async () => {
		const { wishes, requests } = setup({ body: [] });

		expect(await wishes.list('me')).toEqual([]);
		expect(requests).toHaveLength(1);
	});

	it('adds a wish once', async () => {
		const first = setup({ body: [] }, { status: 201 });
		await first.wishes.add('me', SAMBA.id);
		expect(first.requests[1]).toMatchObject({
			method: 'POST',
			body: { user_id: 'me', sneaker_id: SAMBA.id },
		});

		const second = setup({ body: [{ id: 'wish' }] });
		await second.wishes.add('me', SAMBA.id);
		expect(second.requests).toHaveLength(1);
	});

	it('removes only my wish for this reference', async () => {
		const { wishes, requests } = setup({ status: 204 });

		await wishes.remove('me', SAMBA.id);

		expect(requests[0].method).toBe('DELETE');
		expect(requests[0].url.searchParams.get('user_id')).toBe('eq.me');
		expect(requests[0].url.searchParams.get('sneaker_id')).toBe(
			`eq.${SAMBA.id}`
		);
	});

	it.each([
		['list', []],
		['add', [SAMBA.id]],
		['remove', [SAMBA.id]],
	] as const)(
		'fails when the backend refuses to %s',
		async (method, args) => {
			const { wishes } = setup({
				status: 403,
				body: { message: 'refused' },
			});

			const call = wishes[method] as (
				...args: string[]
			) => Promise<unknown>;
			await expect(call('me', ...args)).rejects.toMatchObject({
				message: 'refused',
			});
		}
	);
});
