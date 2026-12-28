import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';

import type { Notifications } from '../domain/notifications';

const ALREADY_THERE = '23505';

function check({ error }: { error: PostgrestError | null }) {
	if (error) throw error;
}

export function createSupabaseNotifications(
	supabase: SupabaseClient
): Notifications {
	return {
		unreadCount: async (accountId) => {
			const { data, error } = await supabase.rpc(
				'get_unread_notification_count',
				{ user_uuid: accountId }
			);
			check({ error });
			return data ?? 0;
		},

		markAllRead: async (accountId) =>
			check(
				await supabase
					.from('notifications')
					.update({ is_read: true })
					.eq('recipient_id', accountId)
					.eq('is_read', false)
			),

		settings: async (accountId) => {
			const { data, error } = await supabase
				.from('users')
				.select('following_additions_enabled, new_followers_enabled')
				.eq('id', accountId)
				.single();
			if (error) throw error;
			return {
				newItems: data.following_additions_enabled ?? true,
				newFollowers: data.new_followers_enabled ?? true,
			};
		},

		changeSettings: async (accountId, { newItems, newFollowers }) =>
			check(
				await supabase
					.from('users')
					.update({
						following_additions_enabled: newItems,
						new_followers_enabled: newFollowers,
					})
					.eq('id', accountId)
			),

		// This backend does not keep the language.
		addDevice: async (accountId, pushToken) => {
			const device = { user_id: accountId, is_active: true };
			const { error } = await supabase
				.from('push_tokens')
				.insert({ ...device, expo_token: pushToken });
			if (error?.code !== ALREADY_THERE) return check({ error });
			check(
				await supabase
					.from('push_tokens')
					.update(device)
					.eq('expo_token', pushToken)
			);
		},

		removeDevice: async (accountId, pushToken) =>
			check(
				await supabase
					.from('push_tokens')
					.update({ is_active: false })
					.eq('user_id', accountId)
					.eq('expo_token', pushToken)
			),
	};
}
