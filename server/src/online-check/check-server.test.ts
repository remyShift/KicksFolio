import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { onTestFinished } from 'vitest';

import { createRoutes } from '../composition/routes';
import type { Database } from '../database/database';
import { createTestDatabase } from '../database/test-database';
import type { Route } from '../http/route';
import type { Files } from '../kernel/files';
import { rateLimits } from '../modules/account/infra/better-auth/schema';
import { users } from '../modules/account/infra/schema';
import { noSource } from '../modules/catalog/infra/no-source';
import { RECORDED_SNEAKERS } from '../modules/catalog/infra/recorded-sneakers';
import { createRecordedSource } from '../modules/catalog/infra/recorded-source';
import { products } from '../modules/catalog/infra/schema';
import { openNoIssue } from '../modules/support/infra/github-issues';
import { createTestFiles, startApi } from '../test-api';
import { checkServer } from './check-server';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

// A sneaker found once stays in the catalogue, and one address opens few accounts.
beforeEach(async () => {
	await database.delete(users);
	await database.delete(rateLimits);
	await database.delete(products);
});

async function startServerOfTest({
	files,
	isOpen = () => true,
}: { files?: Files; isOpen?: (route: Route) => boolean } = {}) {
	const dependencies = {
		database,
		source: createRecordedSource(RECORDED_SNEAKERS),
		files: files ?? (await startFileHost()),
		countWithin: async () => true,
		openIssue: openNoIssue,
		sendPush: async () => [],
	};
	return startApi(database, {
		...dependencies,
		routes: createRoutes(dependencies).filter(isOpen),
	});
}

/** Files that can be read at their address, as those of the store. */
async function startFileHost() {
	const host = createServer((req, res) => {
		const content = files.saved.get(req.url!.slice(1));
		res.writeHead(content ? 200 : 404).end(content);
	}).listen(0, '127.0.0.1');
	await once(host, 'listening');
	onTestFinished(() => void host.close());
	const { port } = host.address() as AddressInfo;
	const files = createTestFiles(`http://127.0.0.1:${port}`);
	return files;
}

describe('the check of a server', () => {
	it('names the step that fails when nobody can sign up', async () => {
		const nobodyAnswers = 'http://127.0.0.1:1';

		await expect(checkServer(nobodyAnswers)).rejects.toThrow(
			/^Creating an account: /
		);
	});

	it('leaves no account on a server that works', async () => {
		const { url } = await startServerOfTest();

		await checkServer(url);

		expect(await database.select().from(users)).toEqual([]);
	});

	it('names the step that fails when no SKU is found', async () => {
		const { url } = await startApi(database, { source: noSource });

		await expect(checkServer(url)).rejects.toThrow(/^Finding a SKU: /);
	});

	it('names the SKU when the answer is another sneaker or nothing', async () => {
		const { url } = await startApi(database, {
			source: { ...noSource, bySku: async () => null },
		});

		await expect(checkServer(url)).rejects.toThrow(
			/^Finding a SKU: .*TEST-001/
		);
	});

	it('names the step that fails when only the catalogue answers', async () => {
		await checkServer((await startServerOfTest()).url);
		await database.delete(rateLimits);
		const { url } = await startApi(database, { source: noSource });

		await expect(checkServer(url)).rejects.toThrow(
			/^Asking the source for an unknown sneaker: /
		);
	});

	it('leaves no account when a step fails', async () => {
		const { url } = await startApi(database, { source: noSource });

		await expect(checkServer(url)).rejects.toThrow();

		expect(await database.select().from(users)).toEqual([]);
	});

	it('names the step that fails when no barcode is found', async () => {
		const source = createRecordedSource(RECORDED_SNEAKERS.slice(0, 1));
		const { url } = await startApi(database, { source });

		await expect(checkServer(url)).rejects.toThrow(
			/^Finding a barcode: .*2000000000039/
		);
	});

	it('names the step that fails when a sent photo cannot be read', async () => {
		const { url } = await startServerOfTest({
			files: createTestFiles('http://127.0.0.1:1'),
		});

		await expect(checkServer(url)).rejects.toThrow(/^Sending a photo: /);
	});

	it('names the step that fails when a pair cannot be added', async () => {
		const { url } = await startServerOfTest({
			isOpen: ({ method, path }) =>
				!(method === 'post' && path === '/items'),
		});

		await expect(checkServer(url)).rejects.toThrow(/^Adding a pair: /);
	});

	it('names the step that fails when the pair is not in the collection', async () => {
		const { url } = await startServerOfTest({
			isOpen: ({ method, path }) =>
				!(method === 'get' && path === '/items'),
		});

		await expect(checkServer(url)).rejects.toThrow(
			/^Reading the collection: /
		);
	});
});
