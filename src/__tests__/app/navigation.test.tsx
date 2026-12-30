import { useState } from 'react';

import { Alert } from 'react-native';

import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { resolve } from 'node:path';

import { RootStack } from '@/composition/RootStack';
import { useMyAccount } from '@/modules/account';
import { createMemoryAccounts } from '@/modules/account/infra/memory-accounts';
import { createMemoryProfiles } from '@/modules/account/infra/memory-profiles';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';
import { fill, send } from '@/modules/account/shared/render-with-accounts';
import {
	DUNK,
	EVERYTHING,
	OWNER,
} from '@/modules/sharing/domain/shared-collection.fixtures';
import { createMemorySharedCollections } from '@/modules/sharing/infra/memory-shared-collections';
import { usePreferences } from '@/platform/preferences/preferences';

import { appWrapper, ME } from '../support/render-in-app';

// The setup file replaces it.
jest.unmock('expo-router');

/** Shows nothing before the account is known, as the splash screen does. */
function Layout() {
	const { status } = useMyAccount();
	const [hasStarted, setHasStarted] = useState(false);
	if (!hasStarted && status !== 'loading') setHasStarted(true);

	return hasStarted && <RootStack status={status} />;
}

/** Opens the real screens. Only the root is replaced, which starts the native modules. */
async function open(
	initialUrl: string,
	dependencies: Parameters<typeof appWrapper>[0]
) {
	const app = await renderRouter(
		{ appDir: resolve('src/app'), overrides: { _layout: Layout } },
		{ initialUrl, wrapper: appWrapper(dependencies) }
	);
	await waitFor(() => expect(app.getPathname()).toBe(initialUrl));
	return app;
}

const openSignedOut = (initialUrl: string) =>
	open(initialUrl, { sessions: createMemorySessions('nobody') });

const openSignedIn = (initialUrl: string) =>
	open(initialUrl, {
		sessions: createMemorySessions({ accountId: ME.id }),
	});

type App = Awaited<ReturnType<typeof open>>;
const expectPath = (app: App, path: string) =>
	waitFor(() => expect(app.getPathname()).toBe(path));

describe('Without an account', () => {
	it.each([
		['Sign Up', '/sign-up'],
		['Login', '/login'],
	])('%s leads from the welcome screen to its form', async (button, path) => {
		const app = await openSignedOut('/welcome');

		await fireEvent.press(await screen.findByText(button));
		await fireEvent.press(await screen.findByText('Continue with Email'));

		await expectPath(app, path);
	});

	it.each([
		['/login', 'Forgot Password?', '/forgot-password'],
		['/sign-up', /Already have an account/, '/login'],
	])('%s leads with "%s" to %s', async (from, link, path) => {
		const app = await openSignedOut(from);

		await fireEvent.press(await screen.findByText(link));

		await expectPath(app, path);
	});

	it.each([
		['/login', '/welcome'],
		['/sign-up', '/welcome'],
		['/forgot-password', '/login'],
		['/sign-up-second', '/sign-up'],
		['/reset-password', '/login'],
	])(
		'the arrow of %s leads to %s when a link opened it',
		async (from, to) => {
			const app = await openSignedOut(from);

			await fireEvent.press(await screen.findByTestId('back-button'));

			await expectPath(app, to);
		}
	);

	it('the arrow goes back to the screen before', async () => {
		const app = await openSignedOut('/sign-up');
		await act(async () => router.push('/login'));
		await expectPath(app, '/login');

		await fireEvent.press(await screen.findByTestId('back-button'));

		await expectPath(app, '/sign-up');
	});

	it('comes back to the login once the reset link is sent', async () => {
		const app = await openSignedOut('/forgot-password');
		await screen.findByLabelText('Email*');
		await fill({ 'Email*': 'ada@example.com' });

		await send('Send');

		await expectPath(app, '/login');
	});

	it('asks for another link when the one of the email is broken', async () => {
		const app = await openSignedOut('/reset-password');

		await fireEvent.press(await screen.findByText('Ask for a new link'));

		await expectPath(app, '/forgot-password');
	});

	it('goes through both steps of the sign up, then to the home', async () => {
		usePreferences.setState({ sizeUnit: 'EU' });
		const profiles = createMemoryProfiles();
		const sessions = createMemorySessions('nobody');
		const accounts = createMemoryAccounts();
		accounts.signUp = async ({ username, size, sizeUnit }) => {
			await profiles.create(ME.id, { username, size, sizeUnit });
			sessions.change({ accountId: ME.id });
			return { isPictureSaved: true };
		};
		const app = await open('/sign-up', { accounts, profiles, sessions });
		await screen.findByLabelText('Username*');
		await fill({
			'Username*': 'Grace_06',
			'Email*': 'grace@example.com',
			'Password*': 'Correct-horse-2',
			'Confirm Password*': 'Correct-horse-2',
		});
		await send('Next');
		await expectPath(app, '/sign-up-second');
		await fill({ 'Sneaker Size* (EU)': '42' });

		await fireEvent.press(screen.getAllByText('Sign Up').at(-1)!);

		await expectPath(app, '/');
	});
});

describe('A visitor of a shared collection', () => {
	async function openShared() {
		const sharedCollections = createMemorySharedCollections({
			[OWNER.id]: { owner: OWNER, items: [DUNK], clothes: [] },
		});
		await sharedCollections.share(OWNER.id, EVERYTHING, 'permanent');
		const app = await open('/share-collection/0', {
			sharedCollections,
			sessions: createMemorySessions('nobody'),
		});
		await screen.findByText('@collector');
		return app;
	}

	it('is led to the login by the message above the sneakers', async () => {
		const app = await openShared();

		await fireEvent.press(await screen.findByText('Connect now'));

		await expectPath(app, '/login');
	});

	it.each([
		['Login', '/login'],
		['Sign Up', '/sign-up'],
	])('is led by %s from the settings to its form', async (button, path) => {
		const app = await openShared();
		await fireEvent.press(await screen.findByTestId('menu-button'));
		await expectPath(app, '/share-collection/anonymous-settings');

		await fireEvent.press(await screen.findByText(button));

		await expectPath(app, path);
	});
});

describe('With an account', () => {
	it.each([
		['Edit profile', '/edit-profile'],
		['Link Social Media', '/social-media'],
	])('the settings lead with "%s" to %s, and back', async (button, path) => {
		const app = await openSignedIn('/settings');

		await fireEvent.press(await screen.findByText(button));
		await expectPath(app, path);

		await fireEvent.press(await screen.findByTestId('back-button'));
		await expectPath(app, '/settings');
	});

	it.each([
		['/edit-profile', { 'Username*': 'Grace_06' }],
		['/social-media', {}],
	])('%s leads to my profile once saved', async (from, changes) => {
		const app = await openSignedIn(from);
		await screen.findByText('Save');

		await fill(changes);
		await send('Save');

		await expectPath(app, '/profile');
	});

	it('the gear of my profile leads to the settings, and back', async () => {
		const app = await openSignedIn('/profile');

		await fireEvent.press(await screen.findByTestId('menu-button'));
		await expectPath(app, '/settings');

		await fireEvent.press(await screen.findByTestId('back-button'));
		await expectPath(app, '/profile');
	});

	it.each([
		['stays when they cancel', 'cancel', '/settings'],
		['goes to the welcome screen', 'destructive', '/welcome'],
	])('signing out %s', async (_, choice, path) => {
		jest.spyOn(Alert, 'alert').mockImplementation((_title, _text, all) =>
			all?.find(({ style }) => style === choice)?.onPress?.()
		);
		const app = await openSignedIn('/settings');

		await fireEvent.press(await screen.findByText('Logout'));

		await expectPath(app, path);
	});
});
