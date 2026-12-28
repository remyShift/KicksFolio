import Toast from 'react-native-toast-message';

import { act, renderHook, waitFor } from '@testing-library/react-native';

import { appWrapper, ME } from '@/__tests__/support/render-in-app';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';

import { announceArrival, useGreetArrival } from './arrival';

// The setup file replaces it.
jest.unmock('@/hooks/ui/useToast');

const show = jest.spyOn(Toast, 'show').mockReturnValue(undefined);

async function setup(sessions = createMemorySessions({ accountId: ME.id })) {
	await renderHook(useGreetArrival, { wrapper: appWrapper({ sessions }) });
	return sessions;
}

const expectToast = (toast: object) =>
	waitFor(() =>
		expect(show).toHaveBeenCalledWith(expect.objectContaining(toast))
	);

describe('useGreetArrival', () => {
	it('waits for the account, then greets once', async () => {
		const sessions = await setup(createMemorySessions('nobody'));

		await act(async () => announceArrival('signedIn'));
		expect(show).not.toHaveBeenCalled();

		await act(async () => sessions.change({ accountId: ME.id }));

		await expectToast({ type: 'success', text1: '👋🏼 Welcome back me' });
		expect(show).toHaveBeenCalledTimes(1);
	});

	it('welcomes a new account', async () => {
		await setup();

		await act(async () => announceArrival('signedUp'));

		await expectToast({ text1: '🎉 Account created' });
	});

	it('says that the picture was not saved', async () => {
		await setup();

		await act(async () => announceArrival('signedUpWithoutPicture'));

		await expectToast({
			type: 'error',
			text2: 'Your picture could not be saved. You can add it from your profile.',
		});
	});
});
