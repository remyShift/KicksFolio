import { Text } from 'react-native';

import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { act } from '@testing-library/react-native';
import { create } from 'zustand';

import { RootStack } from './RootStack';

// The setup file replaces it.
jest.unmock('expo-router');

const useSignedIn = create(() => ({ isSignedIn: false }));
const page = (name: string) => () => <Text>{name}</Text>;

const Layout = () => <RootStack {...useSignedIn()} />;

const open = (initialUrl: string) =>
	renderRouter(
		{
			_layout: Layout,
			'(auth)/_layout': () => <Stack />,
			'(auth)/welcome': page('welcome'),
			'(auth)/login': page('login'),
			'(app)/_layout': () => <Stack />,
			'(app)/index': page('home'),
			'share-collection/[shareToken]': page('shared'),
			'share-collection/anonymous-settings': page('settings'),
		},
		{ initialUrl }
	);

const goTo = (href: '/login' | '/share-collection/anonymous-settings') =>
	act(async () => router.push(href));
const signIn = () =>
	act(async () => useSignedIn.setState({ isSignedIn: true }));

describe('RootStack', () => {
	beforeEach(() => useSignedIn.setState({ isSignedIn: false }));

	it('goes to the app once signed in from the welcome screen', async () => {
		const app = await open('/welcome');
		await goTo('/login');
		expect(app.getPathname()).toBe('/login');

		await signIn();

		expect(app.getSegments()).toEqual(['(app)']);
	});

	it('comes back to the shared collection once signed in from there', async () => {
		const app = await open('/share-collection/token');
		await goTo('/share-collection/anonymous-settings');
		await goTo('/login');

		await signIn();

		expect(app.getPathname()).toBe('/share-collection/token');
	});
});
