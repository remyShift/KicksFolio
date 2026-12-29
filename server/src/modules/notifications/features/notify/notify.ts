import type { Devices } from '../../domain/devices';
import type { Inbox } from '../../domain/inbox';
import { type Notice, QUIET_MINUTES, wants } from '../../domain/notice';
import { type SendPush, textOf } from '../../domain/push';

/** Neither fails: what the person did is already saved. */
export type Notifier = {
	itemAdded(ownerId: string): Promise<void>;
	followed(followerId: string, followedId: string): Promise<void>;
};

type Ports = {
	inbox: Inbox;
	devices: Devices;
	sendPush: SendPush;
	followersOf: (accountId: string) => Promise<string[]>;
	/** Null until they choose one. */
	usernameOf: (accountId: string) => Promise<string | null>;
};

export function createNotifier({
	inbox,
	devices,
	sendPush,
	followersOf,
	usernameOf,
}: Ports): Notifier {
	/** Gives the ones that were told. */
	const record = (
		notice: Notice & { recipientId?: string },
		interested: string[]
	) =>
		inbox.inTurn(notice.actorId, async (notices) => {
			const { type, actorId } = notice;
			if (await notices.isRecent(notice, QUIET_MINUTES[type])) return [];

			const settings = await notices.settingsOf(interested);
			const recipients = interested.filter((id) =>
				wants(type, settings.get(id))
			);
			if (recipients.length > 0) {
				await notices.add({ type, actorId }, recipients);
			}
			return recipients;
		});

	async function push({ type, actorId }: Notice, recipients: string[]) {
		const phones = await devices.of(recipients);
		const username = await usernameOf(actorId);
		if (phones.length === 0 || !username) return;

		const gone = await sendPush(
			phones.map(({ pushToken, language, unread }) => ({
				to: pushToken,
				// The app counts nothing: the number on its icon comes from here.
				badge: unread,
				...textOf(type, language, username),
				data: { type, accountId: actorId },
			}))
		);
		if (gone.length > 0) await devices.forget(gone);
	}

	async function tell(
		notice: Notice & { recipientId?: string },
		findInterested: () => Promise<string[]>
	) {
		try {
			const interested = await findInterested();
			if (interested.length === 0) return;
			const recipients = await record(notice, interested);
			if (recipients.length > 0) await push(notice, recipients);
		} catch (error) {
			console.error(error);
		}
	}

	return {
		itemAdded: (ownerId) =>
			tell({ type: 'item_added', actorId: ownerId }, () =>
				followersOf(ownerId)
			),
		followed: (followerId, followedId) =>
			tell(
				{
					type: 'user_followed',
					actorId: followerId,
					recipientId: followedId,
				},
				async () => [followedId]
			),
	};
}
