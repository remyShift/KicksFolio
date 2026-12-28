import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { createSupabaseNotifications } from './supabase-notifications';

const TOKEN = 'ExponentPushToken[ada]';
const refused = { status: 403, body: { message: 'refused' } };

function setup(...replies: Parameters<typeof createFakeSupabase>) {
	const { client, requests } = createFakeSupabase(...replies);
	return { notifications: createSupabaseNotifications(client), requests };
}

describe('Supabase notifications', () => {
	it('counts what is unread', async () => {
		const { notifications, requests } = setup({ body: 2 });

		expect(await notifications.unreadCount('me')).toBe(2);
		expect(requests[0].body).toEqual({ user_uuid: 'me' });
	});

	it('marks only my own notifications', async () => {
		const { notifications, requests } = setup({});

		await notifications.markAllRead('me');

		expect(requests[0].body).toEqual({ is_read: true });
		expect(requests[0].url.searchParams.get('recipient_id')).toBe('eq.me');
	});

	it('takes a setting that was never chosen for a yes', async () => {
		const { notifications } = setup({
			body: {
				following_additions_enabled: null,
				new_followers_enabled: false,
			},
		});

		expect(await notifications.settings('me')).toEqual({
			newItems: true,
			newFollowers: false,
		});
	});

	it('changes one setting without touching the other', async () => {
		const { notifications, requests } = setup({});

		await notifications.changeSettings('me', { newItems: false });

		expect(requests[0].body).toEqual({
			following_additions_enabled: false,
		});
		expect(requests[0].url.searchParams.get('id')).toBe('eq.me');
	});

	it('adds a device once', async () => {
		const { notifications, requests } = setup(
			{ status: 409, body: { code: '23505', message: 'duplicate' } },
			{}
		);

		await notifications.addDevice('me', TOKEN, 'fr');

		expect(requests.map(({ method }) => method)).toEqual(['POST', 'PATCH']);
		expect(requests[1].body).toEqual({ user_id: 'me', is_active: true });
		expect(requests[1].url.searchParams.get('expo_token')).toBe(
			`eq.${TOKEN}`
		);
	});

	it('stops sending to a device', async () => {
		const { notifications, requests } = setup({});

		await notifications.removeDevice('me', TOKEN);

		expect(requests[0].body).toEqual({ is_active: false });
		expect(requests[0].url.searchParams.get('user_id')).toBe('eq.me');
	});

	it.each<
		[string, (n: ReturnType<typeof setup>['notifications']) => unknown]
	>([
		['unreadCount', (n) => n.unreadCount('me')],
		['markAllRead', (n) => n.markAllRead('me')],
		['settings', (n) => n.settings('me')],
		['changeSettings', (n) => n.changeSettings('me', {})],
		['addDevice', (n) => n.addDevice('me', TOKEN, 'en')],
		['removeDevice', (n) => n.removeDevice('me', TOKEN)],
	])('says when %s is refused', async (_, call) => {
		const { notifications } = setup(refused);

		await expect(call(notifications)).rejects.toMatchObject({
			message: 'refused',
		});
	});
});
