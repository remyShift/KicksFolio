import type { Server } from '@/platform/server';

import type { ChangedItem } from '../domain/changed-item';
import type { Item, Photo } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import type { NewItem } from '../domain/new-item';
import type { ReadPicture } from './read-picture';

/** The server knows the account from the session, so the `accountId` received here is not sent. */
export function createHttpItems(
	server: Server,
	readPicture: ReadPicture
): ItemRepository {
	/** One at a time in a request: a server on Vercel refuses the large ones. */
	async function sendPhoto(address: string) {
		const picture = await readPicture(address);
		return server.call<Photo>('POST', '/v1/photos', picture);
	}

	/** The server forgets the photos of an item that never comes. */
	async function toBody({
		condition,
		status,
		pricePaid,
		estimatedValue,
		note,
		photos,
		details,
	}: NewItem | ChangedItem) {
		const sent = await Promise.all(
			photos.map((photo) =>
				typeof photo === 'string' ? sendPhoto(photo) : photo
			)
		);
		return {
			condition,
			status,
			pricePaid,
			estimatedValue,
			note,
			photos: sent.map(({ id }) => id),
			details,
		};
	}

	return {
		ownedBy: () => server.call<Item[]>('GET', '/v1/items'),
		add: async (_accountId, item) =>
			server.call<Item>('POST', '/v1/items', await toBody(item)),
		save: async (_accountId, item) =>
			server.call<Item>(
				'PUT',
				`/v1/items/${item.id}`,
				await toBody(item)
			),
		remove: (_accountId, itemId) =>
			server.call('DELETE', `/v1/items/${itemId}`),
	};
}
