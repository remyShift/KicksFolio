import { z } from 'zod';

import type { PushData } from '@/modules/notifications/domain/notifications';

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

const EXPO = 'https://exp.host/--/api/v2/push/send';

/** Expo refuses more in one request. */
const BATCH_SIZE = 100;

const answerSchema = z.object({
	data: z.array(
		z.object({
			status: z.enum(['ok', 'error']),
			details: z.object({ error: z.string().optional() }).optional(),
		})
	),
});

export function createExpoPush(url = EXPO): SendPush {
	async function sendBatch(messages: PushMessage[]) {
		const response = await fetch(url, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(
				messages.map((message) => ({ ...message, sound: 'default' }))
			),
			// Someone waits for the end of their own request.
			signal: AbortSignal.timeout(3000),
		});
		if (!response.ok) throw new Error(`Expo answered ${response.status}`);

		// One answer for each message, in the same order.
		const { data } = answerSchema.parse(await response.json());
		return messages
			.filter(
				(_, index) =>
					data[index]?.details?.error === 'DeviceNotRegistered'
			)
			.map(({ to }) => to);
	}

	return async (messages) => {
		const batches: PushMessage[][] = [];
		for (let start = 0; start < messages.length; start += BATCH_SIZE) {
			batches.push(messages.slice(start, start + BATCH_SIZE));
		}
		return (await Promise.all(batches.map(sendBatch))).flat();
	};
}
