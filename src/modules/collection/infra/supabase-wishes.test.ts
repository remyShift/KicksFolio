import { createSupabaseWishes } from './supabase-wishes';
import { KAYANO, SAMBA } from './wish-repository.contract';

// The setup file replaces the client everywhere. Here the real one runs, only the network is fake.
const { createClient } = jest.requireActual<
	typeof import('@supabase/supabase-js')
>('@supabase/supabase-js');

type Reply = { status?: number; body?: unknown };

function setup(...replies: Reply[]) {
	const requests: { method: string; url: URL; body: unknown }[] = [];
	const fetch = async (input: unknown, init?: RequestInit) => {
		requests.push({
			method: init?.method ?? 'GET',
			url: new URL(String(input)),
			body: init?.body ? JSON.parse(String(init.body)) : undefined,
		});
		const { status = 200, body } = replies.shift() ?? {};
		return new Response(body === undefined ? null : JSON.stringify(body), {
			status,
		});
	};
	const client = createClient('https://backend.test', 'key', {
		auth: { persistSession: false, autoRefreshToken: false },
		global: { fetch: fetch as typeof globalThis.fetch },
	});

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
	gender: null,
	description: null,
	image: null,
	brands: null,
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
