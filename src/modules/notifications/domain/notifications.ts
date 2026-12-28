/** What someone wants to be told. */
export type NotificationSettings = {
	/** When someone they follow adds an item. */
	newItems: boolean;
	/** When someone starts to follow them. */
	newFollowers: boolean;
};

export const PUSH_LANGUAGES = ['en', 'fr'] as const;

export type PushLanguage = (typeof PUSH_LANGUAGES)[number];

/** What a push carries. The app opens the profile of this account. */
export type PushData = {
	type: 'item_added' | 'user_followed';
	accountId: string;
};

/** The backend alone decides when to notify someone. */
export type Notifications = {
	unreadCount(accountId: string): Promise<number>;
	markAllRead(accountId: string): Promise<void>;
	settings(accountId: string): Promise<NotificationSettings>;
	/** Changes only the settings it is given. */
	changeSettings(
		accountId: string,
		changes: Partial<NotificationSettings>
	): Promise<void>;
	/** Fine when it is already there: the last account and language win. */
	addDevice(
		accountId: string,
		pushToken: string,
		language: PushLanguage
	): Promise<void>;
	/** To call before signing out. */
	removeDevice(accountId: string, pushToken: string): Promise<void>;
};
