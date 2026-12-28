import { act } from 'react';

import { router } from 'expo-router';

import { fireEvent, render, screen } from '@testing-library/react-native';
import { TestInstance } from 'test-renderer';

import UserPage from '@/app/(app)/(tabs)/profile';
import { useSession } from '@/contexts/authContext';

import { mockUseAuth } from '../../setup/auth';
import { mockSneakers } from './appSetup';

jest.mock('@/hooks/auth/useAuth', () => ({
	useAuth: () => mockUseAuth,
}));

const mockSessionWith = (refreshUserData: () => Promise<void>) => {
	(useSession as jest.Mock).mockReturnValue({
		user: {
			id: '1',
			username: 'testuser',
		},
		userSneakers: [],
		refreshUserData,
		isLoading: false,
		setUserSneakers: jest.fn(),
		setUser: jest.fn(),
		refreshUserSneakers: jest.fn(),
	});
};

describe('User', () => {
	describe('User page render', () => {
		let profileHeader: TestInstance;
		let profileInfo: TestInstance;
		let sneakersCount: TestInstance;

		beforeEach(async () => {
			jest.clearAllMocks();
			await render(<UserPage />);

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
			await render(<UserPage />);

			const addSneakerButton = screen.getByTestId('main-button');
			expect(addSneakerButton).toBeTruthy();
		});

		it('should display sneakers cards if the user has sneakers and the main button is not displayed but the add button is', async () => {
			(useSession as jest.Mock).mockReturnValue({
				user: {
					id: 'test-user-id',
					username: 'testuser',
				},
				userSneakers: mockSneakers,
				refreshUserData: jest.fn(),
				isLoading: false,
				setUserSneakers: jest.fn(),
				setUser: jest.fn(),
				refreshUserSneakers: jest.fn(),
			});

			await render(<UserPage />);

			const sneakers = screen.getAllByTestId('sneaker-card');
			expect(sneakers).toHaveLength(mockSneakers.length);

			expect(screen.queryByTestId('main-button')).toBeNull();
		});

		it('should call modal store functions when the card is pressed', async () => {
			const setModalStep = jest.fn();
			const setIsVisible = jest.fn();
			const setCurrentSneaker = jest.fn();

			const modalState = {
				modalStep: 'index',
				isVisible: false,
				currentSneaker: null,
				setModalStep,
				setIsVisible,
				setCurrentSneaker,
				setContextSneakers: jest.fn(),
				resetModalData: jest.fn(),
			};

			jest.spyOn(
				require('@/store/useModalStore'),
				'useModalStore'
			).mockImplementation((...args: unknown[]) => {
				const [selector] = args as [
					((state: unknown) => unknown) | undefined,
				];
				return selector ? selector(modalState) : modalState;
			});

			(useSession as jest.Mock).mockReturnValue({
				user: {
					id: 'test-user-id',
					username: 'testuser',
				},
				userSneakers: mockSneakers,
				refreshUserData: jest.fn(),
				isLoading: false,
				setUserSneakers: jest.fn(),
				setUser: jest.fn(),
				refreshUserSneakers: jest.fn(),
			});

			await render(<UserPage />);

			const firstSneakerCard = screen.getAllByTestId('sneaker-card')[0];

			await fireEvent.press(firstSneakerCard);

			expect(setCurrentSneaker).toHaveBeenCalledWith(mockSneakers[0]);
			expect(setModalStep).toHaveBeenCalledWith('view');
			expect(setIsVisible).toHaveBeenCalledWith(true);
		});
	});

	describe('Settings navigation', () => {
		let menuButton: TestInstance;

		beforeEach(async () => {
			jest.clearAllMocks();

			await render(<UserPage />);
			menuButton = screen.getByTestId('menu-button');
		});

		it('should navigate to settings when menu button is pressed', async () => {
			await fireEvent.press(menuButton);

			expect(router.push).toHaveBeenCalledWith('/settings');
		});
	});

	describe('Pull to refresh functionality', () => {
		const getRefreshControl = () =>
			screen.getByTestId('scroll-view').props.refreshControl;

		it('should refresh user data when pull-to-refresh is triggered', async () => {
			const refreshUserData = jest.fn().mockResolvedValue(undefined);
			mockSessionWith(refreshUserData);
			await render(<UserPage />);

			await act(async () => {
				await getRefreshControl().props.onRefresh();
			});

			expect(refreshUserData).toHaveBeenCalledTimes(1);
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
			await render(<UserPage />);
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
			await render(<UserPage />);

			expect(getRefreshControl().props.tintColor).toBe('#FF6B6B');
			expect(getRefreshControl().props.progressViewOffset).toBe(60);
		});
	});
});
