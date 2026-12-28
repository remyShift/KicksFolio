import type { SizeUnit } from '@/kernel/shoe-size';
import type { Reference } from '@/modules/catalog/domain/reference';

/** Someone's profile, as I see it. */
export type Collector = {
	id: string;
	username: string;
	pictureUrl: string | null;
	/** Null when they keep it private. */
	instagram: string | null;
	followers: number;
	following: number;
	/** By me. */
	isFollowed: boolean;
};

/** What I see of someone else's item. What they paid stays with them. */
export type VisitedItem = {
	id: string;
	addedAt: string;
	condition: number;
	status: 'rocking' | 'selling' | 'stocking';
	photos: { id: string; url: string }[];
	estimatedValue: number | null;
	details: {
		reference: Reference;
		size: Record<SizeUnit, number>;
		hasOriginalBox: boolean;
		isDeadstock: boolean;
	};
};
