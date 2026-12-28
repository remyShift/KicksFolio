import Toast from 'react-native-toast-message';

import { act, renderHook } from '@testing-library/react-native';

import { useSession } from '@/contexts/authContext';

import { announceArrival, useGreetArrival } from './arrival';

// The setup file replaces it.
jest.unmock('@/hooks/ui/useToast');

const show = jest.spyOn(Toast, 'show').mockReturnValue(undefined);

const setUser = (user: object | null) =>
	(useSession as jest.Mock).mockReturnValue({ user });

describe('useGreetArrival', () => {
	it('waits for the account, then greets once', async () => {
		setUser(null);
		const { rerender } = await renderHook(useGreetArrival);

		await act(async () => announceArrival('signedIn'));
		expect(show).not.toHaveBeenCalled();

		setUser({ username: 'ada' });
		await rerender({});
		await rerender({});

		expect(show).toHaveBeenCalledTimes(1);
		expect(show).toHaveBeenCalledWith(
			expect.objectContaining({
				type: 'success',
				text1: '👋🏼 Welcome back ada',
			})
		);
	});

	it('welcomes a new account', async () => {
		setUser({ username: 'ada' });
		await renderHook(useGreetArrival);

		await act(async () => announceArrival('signedUp'));

		expect(show).toHaveBeenCalledWith(
			expect.objectContaining({ text1: '🎉 Account created' })
		);
	});

	it('says that the picture was not saved', async () => {
		setUser({ username: 'ada' });
		await renderHook(useGreetArrival);

		await act(async () => announceArrival('signedUpWithoutPicture'));

		expect(show).toHaveBeenCalledWith(
			expect.objectContaining({
				type: 'error',
				text2: 'Your picture could not be saved. You can add it from your profile.',
			})
		);
	});
});
