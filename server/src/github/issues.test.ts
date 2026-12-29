import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';

import { githubIssues } from './issues';

const ISSUE = { title: 'Title', body: 'Body', labels: ['one'] };

let received: { method?: string; url?: string; key?: string; body: string }[];
let reply: { status: number; body: unknown };
const github = createServer(async (req, res) => {
	received.push({
		method: req.method,
		url: req.url,
		key: req.headers.authorization,
		body: await text(req),
	});
	res.writeHead(reply.status).end(JSON.stringify(reply.body));
});

const create = () =>
	githubIssues(
		'token',
		`http://127.0.0.1:${(github.address() as AddressInfo).port}`
	);

beforeAll(async () => {
	await new Promise<void>((resolve) =>
		github.listen(0, '127.0.0.1', resolve)
	);
});

afterAll(() => github.close());

beforeEach(() => {
	received = [];
});

describe('the issues of the repository', () => {
	it('opens one and gives its number', async () => {
		reply = { status: 201, body: { number: 42 } };

		expect(await create().open(ISSUE)).toBe(42);

		expect(received).toMatchObject([
			{ method: 'POST', url: '/', key: 'Bearer token' },
		]);
		expect(JSON.parse(received[0]!.body)).toEqual(ISSUE);
	});

	it('lists the open ones of a label', async () => {
		reply = { status: 200, body: [{ title: 'A' }, { title: 'B' }] };

		expect(await create().openTitles('one')).toEqual(['A', 'B']);

		expect(received).toMatchObject([
			{ method: 'GET', url: '/?state=open&labels=one' },
		]);
	});

	it('says when GitHub refuses', async () => {
		reply = { status: 403, body: {} };

		await expect(create().open(ISSUE)).rejects.toThrow('403');
	});
});
