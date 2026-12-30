import { StyleSheet, Text } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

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

async function openHome({ tabs = TabLayout } = {}) {
	const collectors = createMemoryCollectors([ALICE]);
	await collectors.follow(ACCOUNT_ID, ALICE.id);
	return renderRouter(
		{
			'(app)/(tabs)/_layout': tabs,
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

/**
 * The tabs on a phone whose system takes this height at the bottom. Set around
 * them, because Expo Router puts its own safe area inside the wrapper.
 */
const tabsAbove = (bottom: number): typeof TabLayout => ({
	...TabLayout,
	default: () => (
		<SafeAreaInsetsContext.Provider
			value={{ top: 24, right: 0, bottom, left: 0 }}
		>
			<TabLayout.default />
		</SafeAreaInsetsContext.Provider>
	),
});

/** The height of the tab bar, and what is left in it for the icons and the names. */
function tabBar() {
	const { height, paddingTop, paddingBottom } = StyleSheet.flatten(
		screen.root!.queryAll(
			({ props }) =>
				StyleSheet.flatten(props.style)?.paddingBottom !== undefined &&
				StyleSheet.flatten(props.style)?.paddingHorizontal === 15
		)[0].props.style
	);
	return { height, room: height - paddingTop - paddingBottom };
}

describe('The tabs', () => {
	it('say what the one in the middle does', async () => {
		await openHome();

		expect(await screen.findByLabelText('Add')).toBeOnTheScreen();
	});

	it.each([
		['no bar of the system', 0, 85],
		['the gesture bar of Android', 24, 85],
		['the home indicator of an iPhone', 34, 85],
		['the three buttons of Android', 48, 99],
	])('keep room for their names above %s', async (_, bottom, height) => {
		await openHome({ tabs: tabsAbove(bottom) });

		expect(tabBar().room).toBeGreaterThanOrEqual(46);
		expect(tabBar().height).toBe(height);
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

		await fireEvent.press(await screen.findByText('Back'));
		await fireEvent.press(screen.getByLabelText(/^Search/));

		expect(app.getPathname()).toBe('/search');
	});
});
