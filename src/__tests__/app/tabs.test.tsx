import { Text } from 'react-native';

import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { act, fireEvent, screen } from '@testing-library/react-native';

import * as HomeLayout from '@/app/(app)/(tabs)/(home)/_layout';
import CollectorScreen from '@/app/(app)/(tabs)/(home)/collector/[userId]';
import Index from '@/app/(app)/(tabs)/(home)/index';
import * as TabLayout from '@/app/(app)/(tabs)/_layout';
import * as SearchLayout from '@/app/(app)/(tabs)/search/_layout';
import SharedCollectionScreen from '@/app/(app)/(tabs)/search/shared-collection/[shareToken]';
import SharedLayout from '@/app/(app)/(tabs)/search/shared-collection/_layout';
import { visitProfile } from '@/composition/profile/visit-profile';
import { ACCOUNT_ID } from '@/modules/collection/shared/render-in-collection';
import { ALICE } from '@/modules/social/domain/collector.fixtures';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';

import { appWrapper } from '../support/render-in-app';

// The setup file replaces it.
jest.unmock('expo-router');

const page = (name: string) => () => <Text>{name}</Text>;

async function openHome() {
	const collectors = createMemoryCollectors([ALICE]);
	await collectors.follow(ACCOUNT_ID, ALICE.id);
	return renderRouter(
		{
			'(app)/(tabs)/_layout': TabLayout,
			'(app)/(tabs)/(home)/_layout': HomeLayout,
			'(app)/(tabs)/(home)/index': Index,
			'(app)/(tabs)/(home)/collector/[userId]': CollectorScreen,
			'(app)/(tabs)/search/_layout': SearchLayout,
			'(app)/(tabs)/search/index': page('search'),
			'(app)/(tabs)/search/[userId]': CollectorScreen,
			'(app)/(tabs)/search/shared-collection/_layout': SharedLayout,
			'(app)/(tabs)/search/shared-collection/[shareToken]':
				SharedCollectionScreen,
			'(app)/(tabs)/add': page('add'),
			'(app)/(tabs)/wishlist': page('wishlist'),
			'(app)/(tabs)/profile': page('profile'),
		},
		{ initialUrl: '/', wrapper: appWrapper({ collectors }) }
	);
}

describe('The tabs', () => {
	it('say what the one in the middle does', async () => {
		await openHome();

		expect(await screen.findByLabelText('Add')).toBeOnTheScreen();
	});

	it('come back to the home from a profile opened there', async () => {
		const app = await openHome();
		await screen.findByText(/alice/);
		await fireEvent.press(screen.getAllByTestId('collection-card')[1]);
		expect(app.getPathname()).toBe(`/collector/${ALICE.id}`);

		await fireEvent.press(await screen.findByTestId('leave-button'));

		expect(app.getPathname()).toBe('/');
	});

	it('show the search after a profile that a notification opened', async () => {
		const app = await openHome();
		await act(async () => visitProfile(ALICE.id));
		expect(app.getPathname()).toBe(`/search/${ALICE.id}`);

		await fireEvent.press(await screen.findByTestId('leave-button'));
		await fireEvent.press(screen.getByLabelText(/^Search/));

		expect(app.getPathname()).toBe('/search');
	});

	it('go back to the search from there with the system too', async () => {
		const app = await openHome();
		await act(async () => visitProfile(ALICE.id));

		await act(async () => router.back());

		expect(app.getPathname()).toBe('/search');
	});

	it('show the search after a shared collection that a link opened', async () => {
		const app = await openHome();
		const path = '/search/shared-collection/unknown';
		await act(async () => router.replace(path));
		expect(app.getPathname()).toBe(path);

		await fireEvent(await screen.findByText('Back'), 'touchEnd');
		await fireEvent.press(screen.getByLabelText(/^Search/));

		expect(app.getPathname()).toBe('/search');
	});
});
