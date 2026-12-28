import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { RUNNER } from '../domain/reference-search.fixtures';
import { createSupabaseSearch } from './supabase-search';

// The setup file replaces the client everywhere, its error classes included.
jest.unmock('@supabase/supabase-js');

const lookupResult = {
	title: 'Nike Test Runner 1',
	brand: 'Nike',
	sku: 'test01-001',
	gender: 'men',
	description: 'Made up',
	image: 'https://images.test/small.jpg',
	gallery: ['https://images.test/runner.jpg'],
	avg_price: 120,
};

const NOT_IN_CATALOGUE = { body: [] };
const answer = (...data: unknown[]) => ({ body: { data } });
const refusal = (error: string) => ({ status: 400, body: { error } });

function setup(...replies: Parameters<typeof createFakeSupabase>) {
	const { client, requests } = createFakeSupabase(...replies);
	return { search: createSupabaseSearch(client), requests };
}

describe('Supabase search by SKU', () => {
	const row = {
		model: 'Test Runner 1',
		sku: 'TEST01-001',
		gender: 'men',
		description: 'Made up',
		image: { id: '1', uri: 'https://images.test/runner.jpg' },
		brands: { id: 1, name: 'Nike' },
	};

	it('answers from our catalogue first', async () => {
		const { search, requests } = setup({ body: [row] });

		expect(await search.bySku('TEST01-001')).toEqual({
			...RUNNER,
			estimatedValue: null,
		});
		expect(requests).toHaveLength(1);
		expect(requests[0].url.searchParams.get('sku')).toBe('eq.TEST01-001');
	});

	it('answers when the catalogue holds the SKU twice', async () => {
		const { search } = setup({ body: [row, row] });

		expect(await search.bySku('TEST01-001')).toMatchObject({
			model: 'Test Runner 1',
		});
	});

	it('looks elsewhere, then saves what it found', async () => {
		const { search, requests } = setup(
			NOT_IN_CATALOGUE,
			answer(lookupResult),
			{ status: 201 }
		);

		expect(await search.bySku('TEST01-001')).toEqual(RUNNER);
		expect(requests[1].url.pathname).toBe('/functions/v1/sku-lookup');
		expect(requests[1].body).toEqual({ sku: 'TEST01-001' });
		expect(requests[2].url.pathname).toBe('/rest/v1/sneakers');
		expect(requests[2].body).toEqual({
			brand_id: 1,
			model: 'Test Runner 1',
			sku: 'TEST01-001',
			gender: 'men',
			description: 'Made up',
			image: { id: 'TEST01-001', uri: 'https://images.test/small.jpg' },
		});
	});

	it('still answers when it cannot save', async () => {
		const { search } = setup(NOT_IN_CATALOGUE, answer(lookupResult), {
			status: 403,
			body: { message: 'refused' },
		});

		expect(await search.bySku('TEST01-001')).toEqual(RUNNER);
	});

	it('reads a result with almost nothing in it', async () => {
		const { search, requests } = setup(
			NOT_IN_CATALOGUE,
			answer({ title: 'Salomon XT-6', gender: 'unisex' }),
			{ status: 201 }
		);

		expect(await search.bySku('L41086600')).toEqual({
			brand: null,
			model: 'Salomon XT-6',
			sku: null,
			gender: null,
			description: null,
			imageUrl: null,
			estimatedValue: null,
		});
		expect(requests[2].body).toMatchObject({
			brand_id: 10,
			gender: 'men',
			image: null,
		});
	});

	it.each([
		['an empty answer', answer()],
		['a 404 of KicksDB', refusal('KicksDB returned 404: Not Found')],
	])('finds nothing on %s', async (_, reply) => {
		const { search, requests } = setup(NOT_IN_CATALOGUE, reply);

		expect(await search.bySku('NOPE')).toBeNull();
		expect(requests).toHaveLength(2);
	});

	it('fails on any other refusal', async () => {
		const { search } = setup(
			NOT_IN_CATALOGUE,
			refusal('KicksDB returned 429: Too Many Requests')
		);

		await expect(search.bySku('TEST01-001')).rejects.toThrow();
	});
});

describe('Supabase search by barcode', () => {
	it('finds a sneaker, without saving it', async () => {
		const { search, requests } = setup(answer(lookupResult));

		expect(await search.byBarcode('0123456789012')).toEqual(RUNNER);
		expect(requests).toHaveLength(1);
		expect(requests[0].url.pathname).toBe('/functions/v1/barcode-lookup');
		expect(requests[0].body).toEqual({ barcode: '0123456789012' });
	});

	it('finds nothing', async () => {
		const { search } = setup(answer());

		expect(await search.byBarcode('0')).toBeNull();
	});
});
