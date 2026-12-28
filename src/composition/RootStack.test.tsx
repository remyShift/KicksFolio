import { useEffect } from 'react';

import { Text } from 'react-native';

import { type Href, router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { act } from '@testing-library/react-native';
import { create } from 'zustand';

import { RootStack } from './RootStack';

// The setup file replaces it.
jest.unmock('expo-router');

const useSignedIn = create(() => ({
	isStarting: false,
	isSignedIn: false,
	/** Where a notification that was touched leads, once signed in. */
	touched: null as '/(app)/profile' | null,
}));
const page = (name: string) => () => <Text>{name}</Text>;

const Layout = () =>
	useSignedIn().isStarting ? <Text>splash</Text> : <Navigator />;

function Navigator() {
	const { isSignedIn, touched } = useSignedIn();
	useEffect(() => {
		if (isSignedIn && touched) router.push(touched as Href);
	}, [isSignedIn, touched]);

	return <RootStack isSignedIn={isSignedIn} />;
}

const open = (initialUrl: string) =>
	renderRouter(
		{
			_layout: Layout,
			'(auth)/_layout': () => <Stack />,
			'(auth)/welcome': page('welcome'),
			'(auth)/login': page('login'),
			'(app)/_layout': () => <Stack />,
			'(app)/index': page('home'),
			'(app)/profile': page('profile'),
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
	beforeEach(() =>
		useSignedIn.setState({
			isStarting: false,
			isSignedIn: false,
			touched: null,
		})
	);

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

	it('opens a touched notification once the app has started', async () => {
		useSignedIn.setState({
			isStarting: true,
			isSignedIn: true,
			touched: '/(app)/profile',
		});
		const app = await open('/');

		await act(async () => useSignedIn.setState({ isStarting: false }));

		expect(app.getPathname()).toBe('/profile');
	});
});
