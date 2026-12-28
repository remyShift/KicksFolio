import { Alert, Text } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import Constants from 'expo-constants';

import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react-native';

import type { createFakeSupabase } from '@/__tests__/support/fake-supabase';
import {
	SESSION,
	USER,
} from '@/modules/account/infra/supabase-session.fixtures';
import { useItems, useRemoveItem } from '@/modules/collection';
import { JORDAN } from '@/modules/collection/domain/item.fixtures';
import { SharedCollectionView } from '@/modules/sharing';

import { AppProviders, QUERY_CACHE_KEY } from './AppProviders';

const STORED = JORDAN;
const ITEMS = '/rest/v1/collections';
const PROFILE = {
	body: [{ ...USER, username: 'ada', sneaker_size: 42 }],
};
/** What the backend answers. */
const ONE_AIR_MAX = {
	body: [{ id: '2', sneakers: { id: '2', model: 'Air Max 90' } }],
};

// The real client on a fake network.
jest.mock('./supabase', () => {
	const backend = jest
		.requireActual('@/__tests__/support/fake-supabase')
		.createFakeSupabase();
	return { supabase: backend.client, backend };
});
const { client, routes } = jest.requireMock('./supabase').backend as ReturnType<
	typeof createFakeSupabase
>;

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

const signIn = () =>
	act(async () => {
		await client.auth.signInWithPassword({ email: 'ada', password: 'x' });
	});

const signOut = () =>
	act(async () => {
		await client.auth.signOut();
	});

const stored = async () => (await AsyncStorage.getItem(QUERY_CACHE_KEY)) ?? '';

describe('AppProviders', () => {
	beforeEach(() => {
		Object.assign(routes, {
			'/auth/v1/token': { body: SESSION },
			'/auth/v1/logout': { status: 204 },
			'/rest/v1/users': PROFILE,
			[ITEMS]: ONE_AIR_MAX,
		});
	});
	// While the app is still there, so that it forgets the account.
	afterEach(signOut);

	it('shows the items of the last visit, then those of the backend', async () => {
		let answer: (reply: typeof ONE_AIR_MAX) => void = () => {};
		routes[ITEMS] = new Promise((resolve) => {
			answer = resolve;
		});
		await AsyncStorage.setItem(
			QUERY_CACHE_KEY,
			JSON.stringify({
				buster: Constants.expoConfig?.version ?? '',
				timestamp: Date.now(),
				clientState: {
					mutations: [],
					queries: [
						{
							queryKey: ['items', USER.id],
							queryHash: JSON.stringify(['items', USER.id]),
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
		await render(app);

		// The stored session comes back a moment after the launch.
		await signIn();
		expect(await screen.findByText('Air Jordan 1')).toBeOnTheScreen();

		answer(ONE_AIR_MAX);
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();
		await waitFor(async () => expect(await stored()).toContain('Air Max'), {
			timeout: 3000,
		});
	});

	it('keeps a shared collection off the phone, even while it is open', async () => {
		const { rerender } = await render(app);
		await signIn();
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();

		routes['/rest/v1/rpc/get_shared_collection'] = {
			body: [
				{
					user_data: { id: 'ada', username: 'ada_kicks' },
					sneakers_data: [],
				},
			],
		};
		await rerender(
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

	it('refreshes my open link after I remove an item', async () => {
		const link = (count: number) => ({
			body: [
				{
					user_data: { id: USER.id, username: 'ada' },
					sneakers_data: Array.from({ length: count }, (_, id) => ({
						...ONE_AIR_MAX.body[0],
						id,
					})),
				},
			],
		});
		routes['/rest/v1/rpc/get_shared_collection'] = link(1);
		jest.spyOn(Alert, 'alert').mockImplementation(
			(_title, _text, choices) => choices?.at(-1)?.onPress?.()
		);
		function RemoveButton() {
			const removeItem = useRemoveItem();
			return <Text onPress={() => removeItem('2')}>remove</Text>;
		}
		await render(
			<AppProviders>
				<Models />
				<RemoveButton />
				<SharedCollectionView
					token="token"
					onLeave={() => {}}
					renderCollection={({ items }) => (
						<Text>{items.length} shared</Text>
					)}
				/>
			</AppProviders>
		);
		await signIn();
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();
		expect(await screen.findByText('1 shared')).toBeOnTheScreen();

		routes['/rest/v1/rpc/get_shared_collection'] = link(0);
		await fireEvent.press(screen.getByText('remove'));

		expect(await screen.findByText('0 shared')).toBeOnTheScreen();
	});

	it('forgets everything when the account signs out', async () => {
		await render(app);
		await signIn();
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();

		await signOut();

		await waitFor(() =>
			expect(screen.queryByText('Air Max 90')).toBeNull()
		);
		await waitFor(
			async () => expect(await stored()).not.toContain('Air Max'),
			{ timeout: 3000 }
		);
	});
});
