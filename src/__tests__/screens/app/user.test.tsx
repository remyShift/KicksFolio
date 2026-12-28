import { act } from 'react';

import { router } from 'expo-router';

import { fireEvent, screen } from '@testing-library/react-native';
import { TestInstance } from 'test-renderer';

import UserPage from '@/app/(app)/(tabs)/profile';
import { useSession } from '@/contexts/authContext';
import { type Item, toItem } from '@/modules/collection';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '@/modules/collection/shared/render-in-collection';
import { SharingProvider } from '@/modules/sharing';
import { createMemorySharedCollections } from '@/modules/sharing/infra/memory-shared-collections';
import { useModalStore } from '@/store/useModalStore';

import { mockUseAuth } from '../../setup/auth';
import { mockSneakers } from './appSetup';

jest.mock('@/hooks/auth/useAuth', () => ({
	useAuth: () => mockUseAuth,
}));

// The setup file replaces it.
jest.unmock('@/store/useModalStore');

const MINE = mockSneakers.map((sneaker) =>
	toItem({ ...sneaker, user_id: ACCOUNT_ID })
);

async function setup(items: Item[] = []) {
	const repository = createMemoryItems(items);
	const ownedBy = jest.spyOn(repository, 'ownedBy');
	await renderInCollection(
		<SharingProvider
			accountId={ACCOUNT_ID}
			sharedCollections={createMemorySharedCollections()}
		>
			<UserPage />
		</SharingProvider>,
		{ items: repository }
	);
	return { ownedBy };
}

const mockSessionWith = (refreshUserData: () => Promise<void>) => {
	(useSession as jest.Mock).mockReturnValue({
		user: {
			id: '1',
			username: 'testuser',
		},
		refreshUserData,
		isLoading: false,
		setUser: jest.fn(),
	});
};

describe('User', () => {
	describe('User page render', () => {
		let profileHeader: TestInstance;
		let profileInfo: TestInstance;
		let sneakersCount: TestInstance;

		beforeEach(async () => {
			jest.clearAllMocks();
			await setup();

			profileHeader = screen.getByTestId('profile-header');
			profileInfo = screen.getByTestId('profile-info');
			sneakersCount = screen.getByTestId('sneakers-count');
		});

		it('should render the user page', () => {
			expect(sneakersCount.props.children).toBe(0);
			expect(profileHeader).toBeTruthy();
			expect(profileInfo).toBeTruthy();
		});
	});

	describe('User sneakers display', () => {
		it('should display the main button to add a sneaker if the user has no sneakers', async () => {
			await setup();

			const addSneakerButton = await screen.findByTestId('main-button');
			expect(addSneakerButton).toBeTruthy();
		});

		it('should display sneakers cards if the user has sneakers and the main button is not displayed but the add button is', async () => {
			(useSession as jest.Mock).mockReturnValue({
				user: {
					id: 'test-user-id',
					username: 'testuser',
				},
				refreshUserData: jest.fn(),
				isLoading: false,
				setUser: jest.fn(),
			});

			await setup(MINE);

			const sneakers = await screen.findAllByTestId('picture-card');
			expect(sneakers).toHaveLength(mockSneakers.length);

			expect(screen.queryByTestId('main-button')).toBeNull();
		});

		it('should open the modal when the card is pressed', async () => {
			await setup(MINE);

			await fireEvent.press(await screen.findByText('Sneaker 1'));

			expect(useModalStore.getState()).toMatchObject({
				isVisible: true,
				modalStep: 'view',
				currentSneaker: { id: '1', model: 'Sneaker 1' },
			});
		});
	});

	describe('Settings navigation', () => {
		let menuButton: TestInstance;

		beforeEach(async () => {
			jest.clearAllMocks();

			await setup();
			menuButton = screen.getByTestId('menu-button');
		});

		it('should navigate to settings when menu button is pressed', async () => {
			await fireEvent.press(menuButton);

			expect(router.push).toHaveBeenCalledWith('/settings');
		});
	});

	describe('Pull to refresh functionality', () => {
		const getRefreshControl = () =>
			screen.getByTestId('items-view').props.refreshControl;

		it('should refresh user data when pull-to-refresh is triggered', async () => {
			const refreshUserData = jest.fn().mockResolvedValue(undefined);
			mockSessionWith(refreshUserData);
			const { ownedBy } = await setup();

			await act(async () => {
				await getRefreshControl().props.onRefresh();
			});

			expect(refreshUserData).toHaveBeenCalledTimes(1);
			// Once on arrival, once more on pull.
			expect(ownedBy).toHaveBeenCalledTimes(2);
			expect(getRefreshControl().props.refreshing).toBe(false);
		});

		it('should show the refreshing indicator until the refresh ends', async () => {
			let endRefresh = () => {};
			mockSessionWith(
				() =>
					new Promise<void>((resolve) => {
						endRefresh = resolve;
					})
			);
			await setup();
			expect(getRefreshControl().props.refreshing).toBe(false);

			await act(async () => {
				getRefreshControl().props.onRefresh();
			});
			expect(getRefreshControl().props.refreshing).toBe(true);

			await act(async () => {
				endRefresh();
			});
			expect(getRefreshControl().props.refreshing).toBe(false);
		});

		it('should have correct refresh control properties', async () => {
			mockSessionWith(jest.fn());
			await setup();

			expect(getRefreshControl().props.tintColor).toBe('#FF6B6B');
			expect(getRefreshControl().props.progressViewOffset).toBe(60);
		});
	});
});
