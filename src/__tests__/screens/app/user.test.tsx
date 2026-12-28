import { act } from 'react';

import { router } from 'expo-router';

import { fireEvent, screen } from '@testing-library/react-native';

import UserPage from '@/app/(app)/(tabs)/profile';
import { useSheet } from '@/composition/item-sheet/sheet';
import { createMemoryProfiles } from '@/modules/account/infra/memory-profiles';
import type { Item } from '@/modules/collection';
import { JORDAN } from '@/modules/collection/domain/item.fixtures';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';

import { ME, renderInApp } from '../../support/render-in-app';

async function setup(mine: Item[] = []) {
	const items = createMemoryItems(mine);
	const profiles = createMemoryProfiles([ME]);
	const readItems = jest.spyOn(items, 'ownedBy');
	const readProfile = jest.spyOn(profiles, 'mine');
	await renderInApp(<UserPage />, { items, profiles });
	await screen.findByTestId('profile-header');
	return { readItems, readProfile };
}

const pull = () => screen.getByTestId('items-view').props.refreshControl.props;

describe('my profile', () => {
	it('invites to add a first item', async () => {
		await setup();

		expect(screen.getByText('@me')).toBeOnTheScreen();
		expect(await screen.findByTestId('main-button')).toBeOnTheScreen();
	});

	it('opens an item', async () => {
		await setup([JORDAN]);

		await fireEvent.press(await screen.findByText('Air Jordan 1'));

		expect(screen.queryByTestId('main-button')).toBeNull();
		expect(useSheet.getState().step).toEqual({
			name: 'item',
			item: JORDAN,
			shown: [JORDAN],
		});
	});

	it('opens the settings', async () => {
		await setup();

		await fireEvent.press(screen.getByTestId('menu-button'));

		expect(router.push).toHaveBeenCalledWith('/settings');
	});

	it('reads the profile and the items again on pull', async () => {
		const { readItems, readProfile } = await setup();

		await act(async () => pull().onRefresh());

		expect(readItems).toHaveBeenCalledTimes(2);
		expect(readProfile).toHaveBeenCalledTimes(2);
		expect(pull().refreshing).toBe(false);
	});

	it('shows that it refreshes until everything is read', async () => {
		const { readProfile } = await setup();
		let answer = () => {};
		readProfile.mockReturnValue(
			new Promise((resolve) => {
				answer = () => resolve(ME);
			})
		);

		await act(async () => void pull().onRefresh());
		expect(pull().refreshing).toBe(true);

		await act(async () => answer());
		expect(pull().refreshing).toBe(false);
	});
});
