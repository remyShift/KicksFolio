import type {
	PushData,
	PushLanguage,
} from '@/modules/notifications/domain/notifications';

import type { NoticeType } from './notice';

export type PushMessage = {
	/** The push token of a device. */
	to: string;
	title: string;
	body: string;
	/** The number on the icon of the app. */
	badge: number;
	data: PushData;
};

/** Gives the tokens that no longer lead to a device. */
export type SendPush = (messages: PushMessage[]) => Promise<string[]>;

type Text = Pick<PushMessage, 'title' | 'body'>;

const TEXTS: Record<
	NoticeType,
	Record<PushLanguage, (username: string) => Text>
> = {
	item_added: {
		en: (username) => ({
			title: `New from ${username}`,
			body: `${username} added to their collection.`,
		}),
		fr: (username) => ({
			title: `Du nouveau chez ${username}`,
			body: `${username} a complété sa collection.`,
		}),
	},
	user_followed: {
		en: (username) => ({
			title: 'New follower',
			body: `${username} started following you.`,
		}),
		fr: (username) => ({
			title: 'Nouvel abonné',
			body: `${username} a commencé à vous suivre.`,
		}),
	},
};

export const textOf = (
	type: NoticeType,
	language: PushLanguage,
	username: string
) => TEXTS[type][language](username);
