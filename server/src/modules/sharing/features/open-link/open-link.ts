import { hasExpired } from '@/modules/sharing/domain/link-lifetime';
import {
	keepShared,
	type SharedCollection,
} from '@/modules/sharing/domain/shared-collection';

import { type Items, toPublicItem } from '../../../collection';
import type { ShareLinks } from '../../domain/share-links';

/** Gives null when no link has this token, or when it has expired. */
export const openLink =
	({
		links,
		items,
		now = () => new Date(),
	}: {
		links: Pick<ShareLinks, 'find'>;
		items: Pick<Items, 'list'>;
		now?: () => Date;
	}) =>
	async (token: string): Promise<SharedCollection | null> => {
		const link = await links.find(token);
		if (!link || hasExpired(link.expiresAt, now())) return null;

		const { owner, filters } = link;
		const owned = await items.list(owner.id);
		return { owner, items: keepShared(owned.map(toPublicItem), filters) };
	};
