import { Text } from 'react-native';

import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { act, screen } from '@testing-library/react-native';

import SharedCollectionScreen from '@/app/share-collection/[shareToken]';
import { RootStack } from '@/composition/RootStack';
import { useMyAccount } from '@/modules/account';
import { createMemoryProfiles } from '@/modules/account/infra/memory-profiles';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';

import { appWrapper } from '../../support/render-in-app';

// The setup files replace them.
jest.unmock('expo-router');
jest.unmock('@/contexts/authContext');

const page = (name: string) => () => <Text>{name}</Text>;

const ME = {
	id: 'me',
	email: 'me@example.com',
	username: 'me',
	size: 42.5,
	sizeUnit: 'EU',
	pictureUrl: null,
	instagram: null,
	isInstagramVisible: true,
} as const;

/** Opens the link with the real routes around it. */
async function openLink() {
	const sessions = createMemorySessions('nobody');
	const app = await renderRouter(
		{
			_layout: () => <RootStack status={useMyAccount().status} />,
			'(auth)/_layout': () => <Stack />,
			'(auth)/login': page('login'),
			'finish-sign-up': page('finish'),
			'(app)/_layout': () => <Stack />,
			'(app)/(tabs)/_layout': () => <Stack />,
			'(app)/(tabs)/index': page('home'),
			'(app)/(tabs)/search/shared-collection/[shareToken]':
				page('shown in the app'),
			'share-collection/[shareToken]': SharedCollectionScreen,
			'share-collection/anonymous-settings': page('settings'),
		},
		{
			initialUrl: '/share-collection/token',
			wrapper: appWrapper({
				sessions,
				profiles: createMemoryProfiles([ME]),
			}),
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
	});
});
