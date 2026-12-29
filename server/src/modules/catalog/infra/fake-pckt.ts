import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

export const PCKT_KEY = 'pckt-key';

/**
 * As the source writes them: 12 digits, without the zero that a camera may add.
 * See `CatalogStockXProduct.Variants` in https://api.pckt.sh/openapi.json
 */
export function sizeWith(...barcodes: string[]) {
	return {
		barcodes: barcodes.map((identifier) => ({
			identifier_type: 'UPC',
			identifier,
		})),
	};
}

export const RUNNER_IN_PCKT = {
	id: 'runner-id',
	title: 'Nike Test Runner 1',
	brand: 'Nike',
	sku: 'test01-001',
	gender: 'men',
	description: 'Made up',
	image_url: 'https://images.test/small.jpg',
	gallery: ['https://images.test/runner.jpg'],
	avg_price: 120,
	variants: [sizeWith('123456789012')],
};

type Sneaker = Record<string, unknown> & { id: string };
type Reply = { status?: number; body: unknown };

/** What a search leaves out. */
const DETAILS = ['gender', 'description', 'gallery', 'avg_price', 'variants'];

/** For tests. Answers in place of pckt.sh, over the network. */
export async function startFakePckt() {
	const fake = {
		url: '',
		sneakers: [] as Sneaker[],
		/** Every request it got, such as `/search?filter=sku IN ["TEST01-001"]`. */
		requests: [] as string[],
		/** Answers the next requests, one each, before the sneakers do. */
		replies: [] as Reply[],
		close: () => server.close(),
	};

	function answer(url: URL): Reply {
		if (url.pathname === '/product') {
			const id = url.searchParams.get('id');
			const sneaker = fake.sneakers.find((one) => one.id === id);
			return sneaker ? { body: sneaker } : { status: 404, body: {} };
		}
		const matches = matching(url.searchParams);
		return {
			body: fake.sneakers
				.filter(matches)
				.map((sneaker) =>
					Object.fromEntries(
						Object.entries(sneaker).filter(
							([field]) => !DETAILS.includes(field)
						)
					)
				),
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

function matching(parameters: URLSearchParams) {
	const [, field, list] =
		/^(sku|barcodes) IN (\[.*\])$/.exec(parameters.get('filter') ?? '') ??
		[];
	const query = parameters.get('query')?.toLowerCase();

	return (sneaker: Sneaker) => {
		if (!field) {
			return String(sneaker.title).toLowerCase().includes(query!);
		}
		const wanted = JSON.parse(list!) as string[];
		const values =
			field === 'sku'
				? [String(sneaker.sku).toUpperCase()]
				: (
						(sneaker.variants ?? []) as ReturnType<
							typeof sizeWith
						>[]
					).flatMap(({ barcodes }) =>
						(barcodes ?? []).map(({ identifier }) => identifier)
					);
		return values.some((value) => wanted.includes(value));
	};
}
