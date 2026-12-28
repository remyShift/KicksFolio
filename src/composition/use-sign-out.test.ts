import Toast from 'react-native-toast-message';

import { act, renderHook, waitFor } from '@testing-library/react-native';

import { appWrapper } from '@/__tests__/support/render-in-app';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';

import { useSignOut } from './use-sign-out';

// The setup file replaces it.
jest.unmock('@/hooks/ui/useToast');

const show = jest.spyOn(Toast, 'show').mockReturnValue(undefined);

async function signOutOf(sessions: ReturnType<typeof createMemorySessions>) {
	const { result } = await renderHook(useSignOut, {
		wrapper: appWrapper({ sessions }),
	});
	await act(async () => result.current());
}

describe('useSignOut', () => {
	it('ends the session, and says so', async () => {
		const sessions = createMemorySessions({ accountId: 'ada' });
		const end = jest.spyOn(sessions, 'signOut');

		await signOutOf(sessions);

		await waitFor(() =>
			expect(show).toHaveBeenCalledWith(
				expect.objectContaining({ type: 'success' })
			)
		);
		expect(end).toHaveBeenCalledTimes(1);
	});

	it('says that the account is still open without the network', async () => {
		const sessions = createMemorySessions({ accountId: 'ada' });
		jest.spyOn(sessions, 'signOut').mockRejectedValue(new Error('offline'));

		await signOutOf(sessions);

		await waitFor(() =>
			expect(show).toHaveBeenLastCalledWith(
				expect.objectContaining({ text1: 'You are still signed in' })
			)
		);
	});
});
