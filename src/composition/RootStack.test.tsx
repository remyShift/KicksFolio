import { useEffect } from 'react';

import { Text } from 'react-native';

import { type Href, router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { act, screen } from '@testing-library/react-native';
import { colorScheme } from 'nativewind';
import { create } from 'zustand';

import { RootStack } from './RootStack';

type Status = Parameters<typeof RootStack>[0]['status'];

// The setup file replaces it.
jest.unmock('expo-router');

jest.mock('expo-navigation-bar', () => ({
	NavigationBar: 'AndroidNavigationBar',
}));

const useStatus = create(() => ({
	isStarting: false,
	status: 'signedOut' as Status,
	/** Where a notification that was touched leads, once signed in. */
	touched: null as '/(app)/profile' | null,
}));
const page = (name: string) => () => <Text>{name}</Text>;

const Layout = () =>
	useStatus().isStarting ? <Text>splash</Text> : <Navigator />;

function Navigator() {
	const { status, touched } = useStatus();
	const isSignedIn = status === 'signedIn';
	useEffect(() => {
		if (isSignedIn && touched) router.push(touched as Href);
	}, [isSignedIn, touched]);

	return <RootStack status={status} />;
}

const open = (initialUrl: string) =>
	renderRouter(
		{
			_layout: Layout,
			'(auth)/_layout': () => <Stack />,
			'(auth)/welcome': page('welcome'),
			'(auth)/login': page('login'),
			'finish-sign-up': page('finish'),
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
const setStatus = (status: Status) =>
	act(async () => useStatus.setState({ status }));
/** The account loads once the session is open. */
const signIn = async () => {
	await setStatus('loading');
	await setStatus('signedIn');
};

const statusBarStyles = () =>
	screen
		.root!.queryAll(({ props }) => props.statusBarStyle !== undefined)
		.map(({ props }) => props.statusBarStyle);

const navigationBarStyles = () =>
	screen
		.root!.parent!.queryAll(({ type }) => type === 'AndroidNavigationBar')
		.map(({ props }) => props.style);

describe('RootStack', () => {
	afterEach(() => act(() => colorScheme.set('light')));

	beforeEach(() =>
		useStatus.setState({
			isStarting: false,
			status: 'signedOut',
			touched: null,
		})
	);

	it('writes the status bar in the color that shows on the theme', async () => {
		await open('/welcome');
		expect(statusBarStyles()).toContain('dark');

		await act(() => colorScheme.set('dark'));

		expect(statusBarStyles()).toContain('light');
		expect(statusBarStyles()).not.toContain('dark');
	});

	it('draws the Android navigation buttons in the color that shows on the theme', async () => {
		await open('/welcome');
		expect(navigationBarStyles()).toEqual(['dark']);

		await act(() => colorScheme.set('dark'));

		expect(navigationBarStyles()).toEqual(['light']);
	});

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
		useStatus.setState({
			isStarting: true,
			status: 'signedIn',
			touched: '/(app)/profile',
		});
		const app = await open('/');

		await act(async () => useStatus.setState({ isStarting: false }));

		expect(app.getPathname()).toBe('/profile');
	});

	it('asks for the end of the sign up, then goes to the app', async () => {
		const app = await open('/login');

		await setStatus('unfinished');
		expect(app.getPathname()).toBe('/finish-sign-up');

		await setStatus('signedIn');
		expect(app.getSegments()).toEqual(['(app)']);
	});

	it('goes back to the welcome screens after signing out', async () => {
		useStatus.setState({ status: 'signedIn' });
		const app = await open('/');

		await setStatus('signedOut');

		expect(app.getSegments()[0]).toBe('(auth)');
	});
});
