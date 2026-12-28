import { Alert, Share } from 'react-native';

import { act, fireEvent, screen } from '@testing-library/react-native';

import ProfileDisplayContainer from '@/components/screens/app/profile/ProfileDisplayContainer';
import { supabase } from '@/config/supabase/supabase';
import { useSession } from '@/contexts/authContext';
import { toItem } from '@/modules/collection';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '@/modules/collection/shared/render-in-collection';
import {
	useViewDisplayStateStore,
	ViewDisplayState,
} from '@/store/useViewDisplayStateStore';
import { SneakerStatus } from '@/types/sneaker';
import { User } from '@/types/user';

import { mockSneakers } from './appSetup';

// The setup file replaces it.
jest.unmock('@/store/useViewDisplayStateStore');

const table = () =>
	supabase.from('any table') as unknown as jest.Mocked<{
		insert: jest.Mock;
		single: jest.Mock;
	}>;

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
	await renderInCollection(
		<ProfileDisplayContainer
			user={user}
			items={ITEMS}
			refreshing={false}
			onRefresh={jest.fn()}
		/>,
		{ items }
	);
	return { remove };
}

describe('ProfileDisplayContainer', () => {
	let alert: jest.SpyInstance;
	let share: jest.SpyInstance;

	const pressAlertButton = (index: number) =>
		act(async () => alert.mock.calls[0][2][index].onPress());

	const sharedFilters = () => table().insert.mock.calls[0][0].filters;

	beforeEach(() => {
		jest.clearAllMocks();
		useViewDisplayStateStore.setState({
			viewDisplayState: ViewDisplayState.List,
		});
		supabase.auth.getUser = jest
			.fn()
			.mockResolvedValue({ data: { user: ME }, error: null });
		table().single.mockResolvedValue({
			data: { share_token: 'token' },
			error: null,
		});
		alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
		share = jest.spyOn(Share, 'share').mockResolvedValue({
			action: 'sharedAction',
			activityType: undefined,
		});
	});

	it('shares the whole collection without asking', async () => {
		await setup();

		await fireEvent.press(screen.getByTestId('share-button'));

		expect(alert).not.toHaveBeenCalled();
		expect(sharedFilters()).toEqual({
			brands: [],
			sizes: [],
			conditions: [],
			statuses: [],
		});
		expect(share.mock.calls[0][0].message).toContain('(2 sneakers)');
	});

	it('asks before it shares the filtered collection', async () => {
		await setup();
		await fireEvent.press(screen.getByText('Filters'));
		await fireEvent.press(screen.getByRole('button', { name: 'SELLING' }));

		await fireEvent.press(screen.getByTestId('share-button'));
		expect(table().insert).not.toHaveBeenCalled();
		await pressAlertButton(1);

		expect(sharedFilters()).toEqual({
			brands: [],
			sizes: [],
			conditions: [],
			statuses: [SneakerStatus.SELLING],
		});
		expect(share.mock.calls[0][0].message).toContain('(1 sneakers)');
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
