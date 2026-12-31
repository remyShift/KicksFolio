import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

export const PCKT_KEY = 'pckt-key';

/**
 * As the source writes them: 12 digits, without the zero that a camera may add.
 * See https://api.pckt.sh/openapi.json
 */
export function sizeWith(...barcodes: string[]) {
	return {
		identifiers: barcodes.map((identifier) => ({
			identifier_type: 'UPC',
			identifier,
		})),
	};
}

export const RUNNER_IN_PCKT = {
	title: 'Nike Test Runner 1',
	brand: 'Nike',
	sku: 'test01-001',
	gender: 'men',
	description: 'Made up',
	image: 'https://images.test/small.jpg',
	gallery: ['https://images.test/runner.jpg'],
	avg_price: 120,
	variants: [sizeWith('123456789012')],
};

/** Nothing says that the source gives every field, nor in the right shape. */
type Sneaker = { title: string; sku: string } & {
	[field in keyof typeof RUNNER_IN_PCKT]?: unknown;
};
type Reply = { status?: number; body: unknown };

/** For tests. Answers in place of pckt.sh, over the network. */
export async function startFakePckt() {
	const fake = {
		url: '',
		sneakers: [] as Sneaker[],
		/** Every request it got, such as `/kdb/stockx/products?filters=sku IN ["TEST01-001"]`. */
		requests: [] as string[],
		/** Answers the next requests, one each, before the sneakers do. */
		replies: [] as Reply[],
		close: () => server.close(),
	};

	function answer({ pathname, searchParams }: URL): Reply {
		if (pathname === '/catalog/stockx/search') {
			const name = searchParams.get('query')!.toLowerCase();
			return {
				body: fake.sneakers
					.filter(({ title }) => title.toLowerCase().includes(name))
					.map(({ title, brand, sku, image }) => ({
						title,
						brand,
						sku,
						image_url: image,
					})),
			};
		}
		if (pathname !== '/kdb/stockx/products')
			return { status: 404, body: {} };
		const matches = searchParams
			.get('filters')!
			.split(' OR ')
			.map(matching);
		return {
			body: {
				data: fake.sneakers.filter((sneaker) =>
					matches.some((match) => match(sneaker))
				),
			},
		};
	}

	const server = createServer((req, res) => {
		const url = new URL(req.url!, 'http://pckt');
		fake.requests.push(decodeURIComponent(req.url!));
		const { status = 200, body } =
			req.headers.authorization === `Bearer ${PCKT_KEY}`
				? (fake.replies.shift() ?? answer(url))
				: { status: 401, body: {} };
		res.writeHead(status).end(JSON.stringify(body));
	});
	await new Promise<void>((resolve) =>
		server.listen(0, '127.0.0.1', resolve)
	);
	fake.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	return fake;
}

/** Such as `sku IN ["TEST01-001"]`. */
function matching(filter: string) {
	const [, field, list] = /^(sku|barcodes) IN (\[.*\])$/.exec(filter)!;
	const wanted = JSON.parse(list!) as string[];

	return ({ sku, variants }: Sneaker) => {
		const values =
			field === 'sku'
				? [sku.toUpperCase()]
				: ((variants ?? []) as ReturnType<typeof sizeWith>[]).flatMap(
						({ identifiers }) =>
							(identifiers ?? []).map(
								({ identifier }) => identifier
							)
					);
		return values.some((value) => wanted.includes(value));
	};
}
