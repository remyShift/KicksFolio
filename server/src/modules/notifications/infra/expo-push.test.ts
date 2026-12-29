import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { json } from 'node:stream/consumers';

import { createExpoPush } from './expo-push';

const MOST_IN_ONE_REQUEST = 100;
const DATA = { type: 'item_added', accountId: 'ada' } as const;

/** Answers as Expo does, which refuses a request that is too long. */
const expo = createServer(async (req, res) => {
	const messages = (await json(req)) as { to: string }[];
	if (messages.length > MOST_IN_ONE_REQUEST) {
		res.writeHead(400).end('{}');
		return;
	}
	received.push(...messages.map(({ to }) => to));
	const tickets = messages.map(({ to }) =>
		gone.includes(to)
			? { status: 'error', details: { error: 'DeviceNotRegistered' } }
			: { status: 'ok' }
	);
	res.end(JSON.stringify({ data: tickets }));
});
const received: string[] = [];
let gone: string[] = [];

beforeAll(
	() => new Promise<void>((resolve) => expo.listen(0, '127.0.0.1', resolve))
);
afterAll(() => expo.close());

describe('createExpoPush', () => {
	it('reaches more phones than one request can, and says which are gone', async () => {
		const phones = Array.from({ length: 201 }, (_, index) => `${index}`);
		gone = ['0', '150', '200'];
		const { port } = expo.address() as AddressInfo;

		const answer = await createExpoPush(`http://127.0.0.1:${port}`)(
			phones.map((to) => ({
				to,
				title: '',
				body: '',
				badge: 1,
				data: DATA,
			}))
		);

		expect(new Set(received)).toEqual(new Set(phones));
		expect(received).toHaveLength(phones.length);
		expect(answer).toEqual(gone);
	});
});
