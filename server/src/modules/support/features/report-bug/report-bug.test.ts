import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';
import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest';

import type { Database } from '../../../../database/database';
import { createTestDatabase } from '../../../../database/test-database';
import { githubIssues } from '../../../../github/issues';
import { startApi } from '../../../../test-api';
import { openIssuesWith } from '../../infra/github-issues';

const REPORT = {
	title: 'The list is empty',
	description: 'It stays empty after I add a sneaker.',
	device: 'iPhone 17, iOS 27.2, app 1.0.0',
};

type Issue = { title: string; body: string; labels: string[] };

/** Answers in place of GitHub, over the network. */
let status: number;
let received: { authorization?: string; issue: Issue }[];
const github = createServer(async (req, res) => {
	received.push({
		authorization: req.headers.authorization,
		issue: JSON.parse(await text(req)),
	});
	res.writeHead(status).end(JSON.stringify({ number: 42 }));
});

let database: Database;
let api: Awaited<ReturnType<typeof startApi>>;

beforeAll(async () => {
	await new Promise<void>((resolve) =>
		github.listen(0, '127.0.0.1', resolve)
	);
	database = await createTestDatabase();
});

afterAll(() => github.close());

beforeEach(async () => {
	vi.restoreAllMocks();
	status = 201;
	received = [];
	const { port } = github.address() as AddressInfo;
	api = await startApi(database, {
		openIssue: openIssuesWith(
			githubIssues('token', `http://127.0.0.1:${port}`)
		),
	});
});

const send = (body: object) =>
	api.call('/v1/bug-reports', { method: 'POST', body });

describe('a bug report', () => {
	it('opens an issue, without an account', async () => {
		const response = await send(REPORT);

		expect(response.status).toBe(201);
		expect(await response.json()).toEqual({ number: 42 });
		expect(received).toHaveLength(1);
		const [{ authorization, issue }] = received as [(typeof received)[0]];
		expect(authorization).toBe('Bearer token');
		expect(issue.title).toBe('[App] The list is empty');
		expect(issue.labels).toEqual(['bug']);
		expect(issue.body).toContain(REPORT.description);
		expect(issue.body).toContain(REPORT.device);
	});

	it('cannot leave its code block to mention someone', async () => {
		await send({
			...REPORT,
			description: '````\n@someone ![](https://example.com/a.png)',
		});

		const { body } = received[0]!.issue;
		expect(body).toContain(
			'`````text\n````\n@someone ![](https://example.com/a.png)\n`````'
		);
	});

	it.each([
		{ title: 'Bug' },
		{ title: 'x'.repeat(101) },
		{ title: 'Two\nlines' },
		{ description: 'Too short' },
		{ description: 'x'.repeat(1001) },
		{ device: undefined },
	])('is refused with %o', async (change) => {
		expect((await send({ ...REPORT, ...change })).status).toBe(400);
		expect(received).toEqual([]);
	});

	it('says when it could not be sent, without the reason', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		status = 401;

		const response = await send(REPORT);

		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({
			error: {
				code: 'reports_unavailable',
				message: 'The report was not sent. Try again later.',
			},
		});
	});

	it('is limited to five an hour for each address', async () => {
		const statuses: number[] = [];
		for (let sent = 0; sent < 6; sent += 1) {
			statuses.push((await send(REPORT)).status);
		}

		expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
	});
});
