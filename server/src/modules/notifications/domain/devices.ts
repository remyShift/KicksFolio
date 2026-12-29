import type { PushLanguage } from '@/modules/notifications/domain/notifications';

export type Device = {
	pushToken: string;
	language: PushLanguage;
	/** How many notifications its account has not read. */
	unread: number;
};

/** The phones to notify. Each belongs to the last account that signed in on it. */
export type Devices = {
	of(accountIds: string[]): Promise<Device[]>;
	/** Fine when it is already there: the last account and language win. */
	add(
		accountId: string,
		pushToken: string,
		language: PushLanguage
	): Promise<void>;
	/** Does nothing when it belongs to someone else. */
	remove(accountId: string, pushToken: string): Promise<void>;
	/** They no longer lead to a phone. */
	forget(pushTokens: string[]): Promise<void>;
};
