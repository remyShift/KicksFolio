import { isNotNull } from 'drizzle-orm';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type { Database } from '../src/database/database';
import { itemPhotos, products } from '../src/database/schema';
import type { Files } from '../src/files/files';

/** Requests in progress at the same time, far below what Vercel Blob allows. */
const AT_ONCE = 5;

/** The names lie: a third of the old `.jpg` are something else. */
const SIGNATURES: [type: string, matches: (start: string) => boolean][] = [
	['image/jpeg', (start) => start.startsWith('\xff\xd8\xff')],
	['image/png', (start) => start.startsWith('\x89PNG')],
	[
		'image/webp',
		(start) => start.startsWith('RIFF') && start.startsWith('WEBP', 8),
	],
	['image/avif', (start) => start.startsWith('ftypavif', 4)],
];

/**
 * Copies the pictures that the new database names, from `folder` where each is at
 * `<bucket>/<name>`. Sends nothing when one that is not online yet
 * is missing or unreadable. After a failure, it can run
 * again: a picture already online is not sent twice, because each upload counts in
 * the 2,000 a month of the free plan.
 */
export async function importFiles(
	target: Database,
	files: Files,
	folder: string
) {
	const inCatalog = await target
		.select({ path: products.imagePath })
		.from(products)
		.where(isNotNull(products.imagePath));
	const ofItems = await target
		.select({ path: itemPhotos.path })
		.from(itemPhotos);
	const paths = [
		...new Set([...inCatalog, ...ofItems].map((row) => row.path!)),
	];

	const toSend: string[] = [];
	await fewAtOnce(paths, async (file) => {
		if (!(await isOnline(files.urlOf(file)))) toSend.push(file);
	});

	const unusable: string[] = [];
	for (const file of toSend) {
		const content = await readFile(path.join(folder, file)).catch(
			() => null
		);
		if (!content || !typeOf(content)) unusable.push(file);
	}
	if (unusable.length > 0) {
		throw new Error(
			`Missing, or not a picture: ${unusable.sort().join(', ')}`
		);
	}

	await fewAtOnce(toSend, async (file) => {
		const content = await readFile(path.join(folder, file));
		await files.save(file, content, typeOf(content));
	});
	return { pictures: paths.length, sent: toSend.length };
}

/** The first failure stops the others too. */
async function fewAtOnce(
	names: string[],
	work: (name: string) => Promise<void>
) {
	const waiting = [...names];
	const next = async () => {
		for (let name = waiting.shift(); name; name = waiting.shift()) {
			await work(name);
		}
	};
	try {
		await Promise.all(Array.from({ length: AT_ONCE }, next));
	} finally {
		waiting.length = 0;
	}
}

async function isOnline(url: string) {
	const { status } = await fetch(url, { method: 'HEAD' });
	if (status === 200) return true;
	if (status === 404) return false;
	throw new Error(`The new storage answered ${status}.`);
}

function typeOf(content: Buffer) {
	const start = content.toString('latin1', 0, 16);
	return SIGNATURES.find(([, matches]) => matches(start))?.[0];
}
