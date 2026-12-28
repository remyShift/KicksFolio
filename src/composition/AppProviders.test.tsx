import { Text } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import Constants from 'expo-constants';

import { render, screen, waitFor } from '@testing-library/react-native';

import { mockSneakers } from '@/__tests__/screens/app/appSetup';
import type { createFakeSupabase } from '@/__tests__/support/fake-supabase';
import { useSession } from '@/contexts/authContext';
import { toItem, useItems } from '@/modules/collection';
import { SharedCollectionView } from '@/modules/sharing';
import { QUERY_CACHE_KEY } from '@/services/StorageService';

import { AppProviders } from './AppProviders';

const STORED = toItem({ ...mockSneakers[0], model: 'Air Jordan 1' });
/** What the backend answers. */
const ONE_AIR_MAX = {
	body: [{ id: '2', sneakers: { id: '2', model: 'Air Max 90' } }],
};

// One that remembers, unlike the one of the setup file.
jest.mock('@react-native-async-storage/async-storage', () =>
	jest.requireActual(
		'@react-native-async-storage/async-storage/jest/async-storage-mock'
	)
);

// The real client on a fake network.
jest.mock('@/config/supabase/supabase', () => {
	const backend = jest
		.requireActual('@/__tests__/support/fake-supabase')
		.createFakeSupabase();
	return { supabase: backend.client, backend };
});
const { replies } = jest.requireMock('@/config/supabase/supabase')
	.backend as ReturnType<typeof createFakeSupabase>;

function Models() {
	const { data = [] } = useItems();
	return data.map((item) => (
		<Text key={item.id}>{item.details.reference.model}</Text>
	));
}

const app = (
	<AppProviders>
		<Models />
	</AppProviders>
);

const signIn = (id: string | null) =>
	(useSession as jest.Mock).mockReturnValue({ user: id ? { id } : null });

const stored = async () => (await AsyncStorage.getItem(QUERY_CACHE_KEY)) ?? '';

describe('AppProviders', () => {
	it('shows the items of the last visit, then those of the backend', async () => {
		let answer: (reply: typeof ONE_AIR_MAX) => void = () => {};
		replies.push(
			new Promise((resolve) => {
				answer = resolve;
			})
		);
		await AsyncStorage.setItem(
			QUERY_CACHE_KEY,
			JSON.stringify({
				buster: Constants.expoConfig?.version ?? '',
				timestamp: Date.now(),
				clientState: {
					mutations: [],
					queries: [
						{
							queryKey: ['items', 'me'],
							queryHash: '["items","me"]',
							state: {
								data: [STORED],
								dataUpdatedAt: 1,
								status: 'success',
								fetchStatus: 'idle',
							},
						},
					],
				},
			})
		);
		signIn(null);
		const { rerender } = await render(app);

		// The stored user comes back a moment after the launch.
		signIn('me');
		await rerender(
			<AppProviders>
				<Models />
			</AppProviders>
		);
		expect(await screen.findByText('Air Jordan 1')).toBeOnTheScreen();

		answer(ONE_AIR_MAX);
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();
		await waitFor(async () => expect(await stored()).toContain('Air Max'), {
			timeout: 3000,
		});
	});

	it('keeps a shared collection off the phone, even while it is open', async () => {
		replies.push(ONE_AIR_MAX, {
			body: [
				{
					user_data: { id: 'ada', username: 'ada_kicks' },
					sneakers_data: [],
				},
			],
		});
		signIn('me');
		await render(
			<AppProviders>
				<Models />
				<SharedCollectionView
					token="token"
					onLeave={() => {}}
					renderCollection={({ owner }) => (
						<Text>{owner.username}</Text>
					)}
				/>
			</AppProviders>
		);
		expect(await screen.findByText('ada_kicks')).toBeOnTheScreen();

		// The next copy is written with the collection in memory.
		await AsyncStorage.removeItem(QUERY_CACHE_KEY);
		await waitFor(async () => expect(await stored()).toContain('Air Max'), {
			timeout: 3000,
		});
		expect(await stored()).not.toContain('ada_kicks');
	});

	it('forgets everything when the account signs out', async () => {
		replies.push(ONE_AIR_MAX);
		signIn('me');
		const { rerender } = await render(app);
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();

		signIn(null);
		await rerender(
			<AppProviders>
				<Models />
			</AppProviders>
		);

		expect(screen.queryByText('Air Max 90')).toBeNull();
		await waitFor(
			async () => expect(await stored()).not.toContain('Air Max'),
			{ timeout: 3000 }
		);
	});
});
