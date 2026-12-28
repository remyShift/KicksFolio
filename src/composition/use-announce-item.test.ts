import * as SecureStore from 'expo-secure-store';
import * as StoreReview from 'expo-store-review';

import { act, renderHook } from '@testing-library/react-native';

import { mockSneakers } from '@/__tests__/screens/app/appSetup';
import type { createFakeSupabase } from '@/__tests__/support/fake-supabase';
import { useSession } from '@/contexts/authContext';
import { toItem } from '@/modules/collection';

import { useAnnounceItem } from './use-announce-item';

// The real client on a fake network.
jest.mock('@/config/supabase/supabase', () => {
	const backend = jest
		.requireActual('@/__tests__/support/fake-supabase')
		.createFakeSupabase();
	return { supabase: backend.client, backend };
});
const { requests } = jest.requireMock('@/config/supabase/supabase')
	.backend as ReturnType<typeof createFakeSupabase>;

jest.mock('expo-store-review', () => ({
	isAvailableAsync: jest.fn().mockResolvedValue(true),
	requestReview: jest.fn(),
}));

const ITEM = toItem({
	...mockSneakers[0],
	brand: { id: 1, name: 'Nike' },
	model: 'Pegasus',
});

async function announce() {
	(useSession as jest.Mock).mockReturnValue({
		user: { id: 'me', username: 'collector' },
	});
	const { result } = await renderHook(() => useAnnounceItem());
	await act(async () => result.current(ITEM));
}

describe('useAnnounceItem', () => {
	beforeEach(() => {
		jest.useFakeTimers();
		requests.length = 0;
	});
	afterEach(() => jest.useRealTimers());

	it('tells the followers after 15 minutes', async () => {
		await announce();
		await jest.advanceTimersByTimeAsync(14 * 60 * 1000);
		expect(requests).toHaveLength(0);

		await jest.advanceTimersByTimeAsync(60 * 1000);

		expect(requests[0].body).toMatchObject({
			senderId: 'me',
			type: 'single_sneaker_added',
			data: {
				username: 'collector',
				sneaker: { model: 'Pegasus', brand_name: 'Nike' },
			},
		});
	});

	it.each([
		[2, 0],
		[3, 1],
	])(
		'after %d sneakers added before, asks for %d review',
		async (sneakersAddedSinceLastRequest, times) => {
			(SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce(
				JSON.stringify({ sneakersAddedSinceLastRequest })
			);

			await announce();
			await jest.advanceTimersByTimeAsync(2000);

			expect(StoreReview.requestReview).toHaveBeenCalledTimes(times);
		}
	);
});
