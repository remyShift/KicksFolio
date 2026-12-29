import type {
	SharedOwner,
	ShareFilters,
} from '@/modules/sharing/domain/shared-collection';

/** Whoever has the token of a link sees what it shows. */
export type ShareLinks = {
	/** Refuses an owner who has not chosen a username. */
	add(link: {
		token: string;
		ownerId: string;
		filters: ShareFilters;
	}): Promise<void>;
	find(
		token: string
	): Promise<{ owner: SharedOwner; filters: ShareFilters } | null>;
};
