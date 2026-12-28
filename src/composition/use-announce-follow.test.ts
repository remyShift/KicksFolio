import { act, renderHook } from '@testing-library/react-native';

import type { createFakeSupabase } from '@/__tests__/support/fake-supabase';
import { useSession } from '@/contexts/authContext';

import { useAnnounceFollow } from './use-announce-follow';

// The real client on a fake network.
jest.mock('@/config/supabase/supabase', () => {
	const backend = jest
		.requireActual('@/__tests__/support/fake-supabase')
		.createFakeSupabase();
	return { supabase: backend.client, backend };
});
const { requests, replies } = jest.requireMock('@/config/supabase/supabase')
	.backend as ReturnType<typeof createFakeSupabase>;

async function announce(isFollowed: boolean) {
	const refreshUserData = jest.fn();
	(useSession as jest.Mock).mockReturnValue({
		user: { id: 'me', username: 'collector' },
		refreshUserData,
	});
	const { result } = await renderHook(() => useAnnounceFollow());
	await act(async () => result.current('alice', isFollowed));
	return { refreshUserData };
}

describe('useAnnounceFollow', () => {
	beforeEach(() => {
		requests.length = 0;
		replies.length = 0;
	});

	it('tells the collector, and reads my counts again', async () => {
		replies.push(
			{ body: { username: 'alice', new_followers_enabled: true } },
			{ body: { username: 'collector', profile_picture: null } }
		);

		const { refreshUserData } = await announce(true);

		expect(refreshUserData).toHaveBeenCalled();
		const sent = requests.find(({ method }) => method === 'POST');
		expect(sent?.body).toEqual([
			expect.objectContaining({
				recipient_id: 'alice',
				type: 'user_followed',
			}),
		]);
	});

	it('stays quiet when I stop following', async () => {
		const { refreshUserData } = await announce(false);

		expect(refreshUserData).toHaveBeenCalled();
		expect(requests).toEqual([]);
	});
});
