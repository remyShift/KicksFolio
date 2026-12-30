import { Alert, Text } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import Constants from 'expo-constants';

import {
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react-native';

import { FinishSignUpForm, SignInForm, useEndSession } from '@/modules/account';
import { fill, send } from '@/modules/account/shared/render-with-accounts';
import { useItems, useRemoveItem } from '@/modules/collection';
import { anItem, JORDAN } from '@/modules/collection/domain/item.fixtures';
import { SharedCollectionView } from '@/modules/sharing';
import type { SharedCollection } from '@/modules/sharing/domain/shared-collection';
import {
	aSharedItem,
	OWNER,
} from '@/modules/sharing/domain/shared-collection.fixtures';

import { AppProviders, QUERY_CACHE_KEY } from './AppProviders';

const STORED = JORDAN;
const AIR_MAX = anItem({
	id: '2',
	details: { reference: { id: '2', model: 'Air Max 90' } },
});
const ME = {
	id: 'ada',
	email: 'ada@example.com',
	providerPictureUrl: null,
	profile: {
		username: 'ada',
		size: 42,
		sizeUnit: 'EU',
		pictureUrl: null,
		instagramUsername: null,
		isInstagramVisible: true,
	},
};
const SHARED = 'GET /v1/share-links/token';

/** What the server answers to each request, and the cookie it sends with it. */
let answers: Record<string, { body: unknown; cookie?: string }>;
let waiting: Record<string, Promise<unknown>>;

const realFetch = globalThis.fetch;
beforeEach(() => {
	waiting = {};
	answers = {
		'POST /api/auth/sign-in/email': {
			body: {},
			cookie: 'better-auth.session_token=ada',
		},
		'POST /api/auth/sign-out': {
			body: {},
			cookie: 'better-auth.session_token=; Max-Age=0',
		},
		'GET /v1/me': { body: ME },
		'GET /v1/items': { body: [AIR_MAX] },
		'DELETE /v1/items/2': { body: {} },
	};
	globalThis.fetch = async (input, init) => {
		const request = `${init?.method} ${new URL(String(input)).pathname}`;
		await waiting[request];
		const { body, cookie } = answers[request] ?? {
			body: { error: { code: 'not_found', message: request } },
		};
		return new Response(JSON.stringify(body), {
			status: answers[request] ? 200 : 404,
			headers: cookie ? { 'set-cookie': cookie } : {},
		});
	};
});
afterAll(() => {
	globalThis.fetch = realFetch;
});

function Screen() {
	const endSession = useEndSession();
	const { data = [] } = useItems();
	const ignore = () => {};
	return (
		<>
			{data.map((item) => (
				<Text key={item.id}>{item.details.reference.model}</Text>
			))}
			<Text onPress={() => void endSession()}>sign out</Text>
			<SignInForm
				onSignedIn={ignore}
				onSignUp={ignore}
				onForgotten={ignore}
				onBack={ignore}
			/>
		</>
	);
}

const app = (
	<AppProviders>
		<Screen />
	</AppProviders>
);

async function signIn() {
	await fill({ 'Email*': ME.email, 'Password*': 'Correct-horse-1' });
	await send('Login');
}

const signOut = () => fireEvent.press(screen.getByText('sign out'));

const stored = async () => (await AsyncStorage.getItem(QUERY_CACHE_KEY)) ?? '';

describe('AppProviders', () => {
	// While the app is still there, so that it forgets the account.
	afterEach(signOut);

	it('shows the items of the last visit, then those of the server', async () => {
		let answer = () => {};
		waiting['GET /v1/items'] = new Promise<void>((resolve) => {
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
							queryKey: ['items', ME.id],
							queryHash: JSON.stringify(['items', ME.id]),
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

		await signIn();
		expect(await screen.findByText('Air Jordan 1')).toBeOnTheScreen();

		answer();
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();
		await waitFor(async () => expect(await stored()).toContain('Air Max'), {
			timeout: 3000,
		});
	});

	it('keeps a shared collection off the phone, even while it is open', async () => {
		answers[SHARED] = {
			body: {
				owner: { ...OWNER, username: 'bob_kicks' },
				items: [],
				clothes: [],
			} satisfies SharedCollection,
		};
		const { rerender } = await render(app);
		await signIn();
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();

		await rerender(
			<AppProviders>
				<Screen />
				<SharedCollectionView
					token="token"
					onLeave={() => {}}
					renderCollection={({ owner }) => (
						<Text>{owner.username}</Text>
					)}
				/>
			</AppProviders>
		);
		expect(await screen.findByText('bob_kicks')).toBeOnTheScreen();

		// The next copy is written with the collection in memory.
		await AsyncStorage.removeItem(QUERY_CACHE_KEY);
		await waitFor(async () => expect(await stored()).toContain('Air Max'), {
			timeout: 3000,
		});
		expect(await stored()).not.toContain('bob_kicks');
	});

	it('refreshes my open link after I remove an item', async () => {
		answers[SHARED] = {
			body: { owner: OWNER, items: [aSharedItem()] },
		};
		jest.spyOn(Alert, 'alert').mockImplementation(
			(_title, _text, choices) => choices?.at(-1)?.onPress?.()
		);
		function RemoveButton() {
			const removeItem = useRemoveItem();
			return <Text onPress={() => removeItem('2')}>remove</Text>;
		}
		await render(
			<AppProviders>
				<Screen />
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

		answers[SHARED] = { body: { owner: OWNER, items: [] } };
		await fireEvent.press(screen.getByText('remove'));

		expect(await screen.findByText('0 shared')).toBeOnTheScreen();
	});

	it('logs a form of the account that the server fails to answer', async () => {
		const log = jest.spyOn(console, 'error').mockImplementation(() => {});
		delete answers['POST /api/auth/sign-in/email'];
		await render(app);

		await signIn();

		expect(
			await screen.findByText('You could not be signed in. Try again.')
		).toBeOnTheScreen();
		expect(log.mock.calls).toEqual([
			[
				expect.objectContaining({
					name: 'ServerError',
					message: 'POST /api/auth/sign-in/email',
				}),
			],
		]);
		log.mockRestore();
	});

	it('logs once a failed read that also fails a form', async () => {
		const log = jest.spyOn(console, 'error').mockImplementation(() => {});
		answers['GET /v1/me'] = { body: { ...ME, profile: null } };
		answers['GET /v1/usernames/ada'] = { body: { isAvailable: true } };
		answers['PUT /v1/me/profile'] = { body: {} };
		const { rerender } = await render(app);
		await signIn();
		await rerender(
			<AppProviders>
				<FinishSignUpForm onFinished={() => {}} onBack={() => {}} />
			</AppProviders>
		);
		delete answers['GET /v1/me'];

		await fill({ 'Username*': 'ada', 'Sneaker Size* (US)': '9' });
		await send('Sign Up');

		await waitFor(() => expect(log).toHaveBeenCalled(), { timeout: 3000 });
		await screen.findByTestId('error-message');
		expect(log).toHaveBeenCalledTimes(1);
		log.mockRestore();
		await rerender(app);
	});

	it('forgets everything when the account signs out', async () => {
		await render(app);
		await signIn();
		expect(await screen.findByText('Air Max 90')).toBeOnTheScreen();
		// Written a moment later: without it, there would be nothing to forget.
		await waitFor(async () => expect(await stored()).toContain('Air Max'), {
			timeout: 3000,
		});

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
