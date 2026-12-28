import type * as Supabase from '@supabase/supabase-js';

// The setup file of the tests replaces the client everywhere. Here the real one runs, only the network is fake.
const { createClient } = jest.requireActual<typeof Supabase>(
	'@supabase/supabase-js'
);

type Reply = { status?: number; body?: unknown; count?: number };

/**
 * For tests: a client that gives these replies in order, and the requests it sent.
 * A pending reply keeps its request waiting. More replies can be pushed later.
 * What is in `routes` answers its path every time, whatever the order.
 */
export function createFakeSupabase(...replies: (Reply | Promise<Reply>)[]) {
	const routes: Record<string, Reply | Promise<Reply>> = {};
	const requests: { method: string; url: URL; body: unknown }[] = [];
	const fetch = async (input: unknown, init?: RequestInit) => {
		const url = new URL(String(input));
		requests.push({
			method: init?.method ?? 'GET',
			url,
			body:
				typeof init?.body === 'string'
					? JSON.parse(init.body)
					: init?.body,
		});
		const {
			status = 200,
			body,
			count,
		} = (await (routes[url.pathname] ?? replies.shift())) ?? {};
		return new Response(body === undefined ? null : JSON.stringify(body), {
			status,
			headers: {
				'Content-Type': 'application/json',
				...(count !== undefined && { 'Content-Range': `*/${count}` }),
			},
		});
	};
	const client = createClient('https://backend.test', 'key', {
		auth: { persistSession: false, autoRefreshToken: false },
		global: { fetch: fetch as typeof globalThis.fetch },
	});

	return { client, requests, replies, routes };
}
