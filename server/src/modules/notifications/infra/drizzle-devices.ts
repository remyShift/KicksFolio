import { and, eq, inArray, isNull } from 'drizzle-orm';

import type { Database } from '../../../database/database';
import type { Devices } from '../domain/devices';
import { devices, notifications } from './schema';

export function createDrizzleDevices(database: Database): Devices {
	return {
		of: (accountIds) =>
			database
				.select({
					pushToken: devices.pushToken,
					language: devices.language,
					unread: database.$count(
						notifications,
						and(
							eq(notifications.recipientId, devices.userId),
							isNull(notifications.readAt)
						)
					),
				})
				.from(devices)
				.where(inArray(devices.userId, accountIds)),

		async add(accountId, pushToken, language) {
			const device = { userId: accountId, language };
			await database
				.insert(devices)
				.values({ pushToken, ...device })
				.onConflictDoUpdate({
					target: devices.pushToken,
					set: device,
				});
		},

		async remove(accountId, pushToken) {
			await database
				.delete(devices)
				.where(
					and(
						eq(devices.pushToken, pushToken),
						eq(devices.userId, accountId)
					)
				);
		},

		async forget(pushTokens) {
			await database
				.delete(devices)
				.where(inArray(devices.pushToken, pushTokens));
		},
	};
}
