import { Text } from 'react-native';

import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { act, screen } from '@testing-library/react-native';

import * as SearchLayout from '@/app/(app)/(tabs)/search/_layout';
import SharedLayout from '@/app/(app)/(tabs)/search/shared-collection/_layout';
import SharedCollectionScreen from '@/app/share-collection/[shareToken]';
import { RootStack } from '@/composition/RootStack';
import { useMyAccount } from '@/modules/account';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';

import { appWrapper, ME } from '../support/render-in-app';

// The setup file replaces it.
jest.unmock('expo-router');

const page = (name: string) => () => <Text>{name}</Text>;

const Layout = () => <RootStack status={useMyAccount().status} />;

/** Opens the link with the real routes around it. */
async function openLink() {
	const sessions = createMemorySessions('nobody');
	const app = await renderRouter(
		{
			_layout: Layout,
			'(auth)/_layout': () => <Stack />,
			'(auth)/login': page('login'),
			'finish-sign-up': page('finish'),
			'(app)/_layout': () => <Stack />,
			'(app)/(tabs)/_layout': () => <Stack />,
			'(app)/(tabs)/index': page('home'),
			'(app)/(tabs)/search/_layout': SearchLayout,
			'(app)/(tabs)/search/index': page('search'),
			'(app)/(tabs)/search/shared-collection/_layout': SharedLayout,
			'(app)/(tabs)/search/shared-collection/[shareToken]':
				page('shown in the app'),
			'share-collection/[shareToken]': SharedCollectionScreen,
			'share-collection/anonymous-settings': page('settings'),
		},
		{
			initialUrl: '/share-collection/token',
			wrapper: appWrapper({ sessions }),
		}
	);
	return { app, sessions };
}

describe('A shared collection', () => {
	it('is shown in the app once signed in from its link', async () => {
		const { app, sessions } = await openLink();
		await act(async () => router.push('/login'));

		await act(async () => sessions.change({ accountId: ME.id }));

		expect(await screen.findByText('shown in the app')).toBeOnTheScreen();
		expect(app.getPathname()).toBe('/search/shared-collection/token');

		await act(async () => router.back());
		expect(app.getPathname()).toBe('/search');
	});
});
