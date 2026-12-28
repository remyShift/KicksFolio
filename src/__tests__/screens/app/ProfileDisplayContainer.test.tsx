import { Alert, Share } from 'react-native';

import { act, fireEvent, screen } from '@testing-library/react-native';

import ProfileDisplayContainer from '@/components/screens/app/profile/ProfileDisplayContainer';
import { useSession } from '@/contexts/authContext';
import { toItem } from '@/modules/collection';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '@/modules/collection/shared/render-in-collection';
import { SharingProvider } from '@/modules/sharing';
import { createMemorySharedCollections } from '@/modules/sharing/infra/memory-shared-collections';
import {
	useViewDisplayStateStore,
	ViewDisplayState,
} from '@/store/useViewDisplayStateStore';
import { SneakerStatus } from '@/types/sneaker';
import { User } from '@/types/user';

import { mockSneakers } from './appSetup';

// The setup file replaces it.
jest.unmock('@/store/useViewDisplayStateStore');

const ME = { id: 'me', username: 'me' } as User;
const SOMEONE = { id: 'someone', username: 'someone' } as User;
const ITEMS = [
	{ ...mockSneakers[0], id: 'rocking' },
	{ ...mockSneakers[0], id: 'selling', status_id: SneakerStatus.SELLING },
].map(toItem);

async function setup(user = ME) {
	(useSession as jest.Mock).mockReturnValue({
		user: ME,
		refreshUserData: jest.fn(),
	});
	const items = createMemoryItems([]);
	const remove = jest.spyOn(items, 'remove');
	const sharedCollections = createMemorySharedCollections();
	const share = jest.spyOn(sharedCollections, 'share');
	await renderInCollection(
		<SharingProvider
			accountId={ACCOUNT_ID}
			sharedCollections={sharedCollections}
		>
			<ProfileDisplayContainer
				user={user}
				items={ITEMS}
				refreshing={false}
				onRefresh={jest.fn()}
			/>
		</SharingProvider>,
		{ items }
	);
	return { remove, share };
}

describe('ProfileDisplayContainer', () => {
	let alert: jest.SpyInstance;

	const pressAlertButton = (index: number) =>
		act(async () => alert.mock.calls[0][2][index].onPress());

	beforeEach(() => {
		jest.clearAllMocks();
		useViewDisplayStateStore.setState({
			viewDisplayState: ViewDisplayState.List,
		});
		alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
		jest.spyOn(Share, 'share').mockResolvedValue({
			action: 'sharedAction',
			activityType: undefined,
		});
	});

	it('shares the items that the filters keep', async () => {
		const { share } = await setup();
		await fireEvent.press(screen.getByText('Filters'));
		await fireEvent.press(screen.getByRole('button', { name: 'SELLING' }));

		await fireEvent.press(screen.getByTestId('share-button'));
		await pressAlertButton(1);

		expect(share).toHaveBeenCalledWith(ACCOUNT_ID, {
			brands: [],
			sizes: [],
			conditions: [],
			statuses: ['selling'],
		});
	});

	it('deletes one of my sneakers once confirmed', async () => {
		const { remove } = await setup();

		await fireEvent.press(screen.getAllByText('Delete')[0]);
		expect(remove).not.toHaveBeenCalled();
		await pressAlertButton(1);

		expect(remove).toHaveBeenCalledWith(ACCOUNT_ID, 'rocking');
	});

	it("does not let me share or delete someone else's sneakers", async () => {
		await setup(SOMEONE);

		expect(screen.queryByTestId('share-button')).toBeNull();
		expect(screen.queryByText('Delete')).toBeNull();
		expect(screen.getAllByText('View')).toHaveLength(2);
	});
});
