import type {
	NotificationSettings,
	PushData,
} from '@/modules/notifications/domain/notifications';

export type NoticeType = PushData['type'];

/** Someone did something that others want to know. */
export type Notice = { type: NoticeType; actorId: string };

/**
 * Minutes before the same person notifies again of the same thing. Someone often adds
 * several items in a row, or follows and unfollows again and again.
 */
export const QUIET_MINUTES: Record<NoticeType, number> = {
	item_added: 15,
	user_followed: 24 * 60,
};

export const DEFAULT_SETTINGS: NotificationSettings = {
	newItems: true,
	newFollowers: true,
};

export function wants(
	type: NoticeType,
	{ newItems, newFollowers }: NotificationSettings = DEFAULT_SETTINGS
) {
	return type === 'item_added' ? newItems : newFollowers;
}
