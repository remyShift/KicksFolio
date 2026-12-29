import { Alert, Linking, Share } from 'react-native';

import { act, fireEvent, screen } from '@testing-library/react-native';

import { ME, renderInApp } from '@/__tests__/support/render-in-app';
import type { Item } from '@/modules/collection';
import {
	AIR_MAX,
	JORDAN,
	PEGASUS,
} from '@/modules/collection/domain/item.fixtures';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import { createMemorySharedCollections } from '@/modules/sharing/infra/memory-shared-collections';
import { ALICE } from '@/modules/social/domain/collector.fixtures';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';
import { usePreferences } from '@/platform/preferences/preferences';

import { CollectionProfile } from './CollectionProfile';
import type { ProfileOwner } from './profile-owner';

async function setup(
	owner: ProfileOwner = ME,
	shown: Item[] = [JORDAN, PEGASUS]
) {
	const items = createMemoryItems([]);
	const remove = jest.spyOn(items, 'remove');
	const sharedCollections = createMemorySharedCollections();
	const share = jest.spyOn(sharedCollections, 'share');
	await renderInApp(
		<CollectionProfile
			owner={owner}
			items={shown}
			refreshing={false}
			onRefresh={jest.fn()}
		/>,
		{
			items,
			sharedCollections,
			collectors: createMemoryCollectors([ALICE]),
		}
	);
	return { remove, share };
}

describe('CollectionProfile', () => {
	let alert: jest.SpyInstance;

	const pressAlertButton = (index: number) =>
		act(async () => alert.mock.lastCall[2][index].onPress());

	beforeEach(() => {
		usePreferences.setState({ displayMode: 'list' });
		alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
		jest.spyOn(Share, 'share').mockResolvedValue({
			action: 'sharedAction',
			activityType: undefined,
		});
	});

	it('shares the items that the filters keep', async () => {
		const { share } = await setup();
		await fireEvent.press(await screen.findByText('Filters'));
		await fireEvent.press(screen.getByRole('button', { name: 'SELLING' }));

		await fireEvent.press(await screen.findByTestId('share-button'));
		await fireEvent.press(screen.getByRole('radio', { name: '1 day' }));
		await fireEvent.press(screen.getByRole('button', { name: 'Share' }));

		expect(share).toHaveBeenCalledWith(
			ME.id,
			{
				brands: [],
				sizes: [],
				conditions: [],
				statuses: ['selling'],
			},
			'day'
		);
	});

	it('adds up what the sneakers are worth', async () => {
		await setup(ME, [JORDAN, AIR_MAX, PEGASUS]);

		expect(await screen.findByText('$340')).toBeOnTheScreen();
	});

	it('opens the Instagram of the owner', async () => {
		const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
		await setup(ALICE);

		await fireEvent.press(await screen.findByTestId('instagram-link'));

		expect(openURL).toHaveBeenCalledWith(
			'https://instagram.com/alice.kicks'
		);
	});

	it('deletes one of my items once confirmed', async () => {
		const { remove } = await setup();

		await fireEvent.press((await screen.findAllByText('Delete'))[0]);
		expect(remove).not.toHaveBeenCalled();
		await pressAlertButton(1);

		expect(remove).toHaveBeenCalledWith(ME.id, JORDAN.id);
	});

	it("does not let me share or delete someone else's items", async () => {
		await setup(ALICE);

		expect(await screen.findByText('Follow')).toBeOnTheScreen();
		expect(screen.queryByTestId('share-button')).toBeNull();
		expect(screen.queryByText('Delete')).toBeNull();
		expect(screen.getAllByText('View')).toHaveLength(2);
	});
});
