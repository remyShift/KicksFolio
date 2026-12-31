import { randomUUID } from 'node:crypto';

type FoundSneaker = { sku: string };
type Photo = { id: string; url: string };

/** Sends the content as a JPEG or as JSON, or only asks without any. */
type Call = (path: string, content?: unknown) => Promise<Response>;

/** The start of a JPEG, which is all the server looks at. */
const PHOTO = Buffer.from('ffd8ffe000104a464946', 'hex');

/** Does what a new collector does, and throws at the first thing that does not work. */
export async function checkServer(url: string) {
	const password = randomUUID();
	const call = await step('Creating an account', () => signUp(url, password));
	const deleteAccount = () => call('/api/auth/delete-user', { password });
	try {
		await collect(call);
	} catch (error) {
		// The step that failed says more than a deletion that fails too.
		await deleteAccount().catch(() => {});
		throw error;
	}
	await step('Deleting the account', deleteAccount);
}

async function collect(call: Call) {
	const sneaker = await step('Finding a SKU', () =>
		find(call, 'sku=TEST-001', 'TEST-001')
	);
	await step('Finding a barcode', () =>
		find(call, 'barcode=2000000000039', 'TEST-002')
	);
	// The two above stay in the catalogue, which then finds them without the source.
	await step('Asking the source for an unknown sneaker', () =>
		call('/v1/references/search?sku=TEST-999')
	);
	const photo = await step('Sending a photo', () => sendPhoto(call));
	await step('Adding a pair', () =>
		call('/v1/items', pairOf(sneaker, photo))
	);
	await step('Reading the collection', () => findPairWith(call, photo));
}

const pairOf = (reference: FoundSneaker, photo: Photo) => ({
	condition: 9,
	status: 'rocking',
	pricePaid: null,
	estimatedValue: null,
	photos: [photo.id],
	details: {
		size: { EU: 42, US: 8.5 },
		hasOriginalBox: true,
		isDeadstock: false,
		reference,
	},
});

async function step<Result>(name: string, act: () => Promise<Result>) {
	try {
		return await act();
	} catch (error) {
		throw new Error(`${name}: ${String(error)}`, { cause: error });
	}
}

/** Gives what calls the server in the name of the new account. */
async function signUp(url: string, password: string): Promise<Call> {
	const response = await send(`${url}/api/auth/sign-up/email`, {
		content: {
			email: `check-${randomUUID()}@example.com`,
			password,
			name: '',
		},
	});
	const cookie = response.headers
		.getSetCookie()
		.map((written) => written.split(';')[0])
		.join('; ');
	return (path, content) => send(`${url}${path}`, { cookie, content });
}

async function find(call: Call, search: string, sku: string) {
	const response = await call(`/v1/references/search?${search}`);
	const found = (await response.json()) as FoundSneaker | null;
	if (found?.sku !== sku) throw new Error(`${search} does not find ${sku}`);
	return found;
}

async function sendPhoto(call: Call) {
	const response = await call('/v1/photos', PHOTO);
	const photo = (await response.json()) as Photo;
	const { ok, status } = await fetch(photo.url);
	if (!ok) throw new Error(`Status ${status} when reading ${photo.url}`);
	return photo;
}

async function findPairWith(call: Call, photo: Photo) {
	const response = await call('/v1/items');
	const items = (await response.json()) as { photos: Photo[] }[];
	const isThere = items.some(({ photos }) =>
		photos.some(({ url }) => url === photo.url)
	);
	if (!isThere) throw new Error('The new pair is missing');
}

async function send(
	url: string,
	{ cookie = '', content }: { cookie?: string; content?: unknown }
) {
	const isPhoto = Buffer.isBuffer(content);
	const response = await fetch(url, {
		method: content ? 'POST' : 'GET',
		headers: {
			'content-type': isPhoto
				? 'application/octet-stream'
				: 'application/json',
			origin: 'kicksfolio://',
			cookie,
		},
		body: isPhoto ? new Uint8Array(content) : JSON.stringify(content),
	});
	if (!response.ok) throw new Error(`Status ${response.status}`);
	return response;
}
