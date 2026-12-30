import { hasExpired } from '@/modules/sharing/domain/link-lifetime';
import {
	keepShared,
	type SharedCollection,
} from '@/modules/sharing/domain/shared-collection';

import {
	type Clothes,
	type Items,
	toPublicGarment,
	toPublicItem,
} from '../../../collection';
import type { ShareLinks } from '../../domain/share-links';

/** Gives null when no link has this token, or when it has expired. */
export const openLink =
	({
		links,
		items,
		clothes,
		now = () => new Date(),
	}: {
		links: Pick<ShareLinks, 'find'>;
		items: Pick<Items, 'list'>;
		clothes: Pick<Clothes, 'list'>;
		now?: () => Date;
	}) =>
	async (token: string): Promise<SharedCollection | null> => {
		const link = await links.find(token);
		if (!link || hasExpired(link.expiresAt, now())) return null;

		const { owner, filters } = link;
		const [sneakers, garments] = await Promise.all([
			items.list(owner.id),
			clothes.list(owner.id),
		]);
		return keepShared(
			{
				owner,
				items: sneakers.map(toPublicItem),
				clothes: garments.map(toPublicGarment),
			},
			filters
		);
	};
