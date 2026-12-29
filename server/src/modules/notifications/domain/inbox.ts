import type { NotificationSettings } from '@/modules/notifications/domain/notifications';

import type { Notice } from './notice';

export type Notices = {
	/** With `recipientId`, only the ones this person got. */
	isRecent(
		notice: Notice & { recipientId?: string },
		minutes: number
	): Promise<boolean>;
	/** Without the accounts that never chose. */
	settingsOf(
		accountIds: string[]
	): Promise<Map<string, NotificationSettings>>;
	add(notice: Notice, recipientIds: string[]): Promise<void>;
};

/** What each account was told, and what it wants to be told. */
export type Inbox = {
	/** Two calls for the same person wait for each other. Keeps everything, or nothing when it fails. */
	inTurn<Result>(
		actorId: string,
		work: (notices: Notices) => Promise<Result>
	): Promise<Result>;
	unreadCount(accountId: string): Promise<number>;
	markAllRead(accountId: string): Promise<void>;
	/** Null when this account never chose. */
	settings(accountId: string): Promise<NotificationSettings | null>;
	/** Changes only the settings it is given. */
	changeSettings(
		accountId: string,
		changes: Partial<NotificationSettings>
	): Promise<void>;
};
