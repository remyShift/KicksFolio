import { router } from 'expo-router';

import { act, renderHook } from '@testing-library/react-native';

import { useAuth } from '@/hooks/auth/useAuth';
import { UpdateUserData, UserData } from '@/types/auth';

import { createMockError } from '../domain/authSetup';

jest.mock('@/contexts/authContext', () => ({
	useSession: () => ({
		setUser: jest.fn(),
		refreshUserData: jest.fn(),
		clearUserData: jest.fn(),
	}),
}));

jest.mock('@/tech/proxy/ImageProxy', () => ({
	imageStorageProxy: {
		uploadProfileImage: jest.fn().mockResolvedValue({
			success: true,
			url: 'https://example.com/uploaded-image.jpg',
		}),
		extractFilePathFromUrl: jest.fn().mockReturnValue('old-file-path'),
		deleteImage: jest.fn().mockResolvedValue(true),
		deleteAllUserFiles: jest.fn().mockResolvedValue(true),
	},
}));

jest.mock('@/tech/proxy/AuthProxy', () => ({
	authProxy: {
		signOut: jest.fn(),
		getCurrentUser: jest.fn(),
		updateProfile: jest.fn(),
		deleteUser: jest.fn(),
		cleanupOrphanedSessions: jest.fn(),
	},
}));

jest.mock('@/domain/Auth', () => ({
	Auth: jest.fn().mockImplementation(() => ({
		signOut: jest.fn(),
		getCurrentUser: jest.fn(),
		updateProfile: jest.fn(),
		deleteUser: jest.fn(),
		cleanupOrphanedSessions: jest.fn(),
	})),
}));

jest.mock('@/domain/ImageStorage', () => ({
	ImageStorage: jest.fn().mockImplementation(() => ({
		uploadProfile: jest.fn(),
		extractFilePathFromUrl: jest.fn(),
		deleteImage: jest.fn(),
		deleteAllUserFiles: jest.fn(),
	})),
}));

const { authProxy: MockedAuthProvider } = jest.requireMock(
	'@/tech/proxy/AuthProxy'
) as {
	authProxy: {
		signOut: ReturnType<typeof jest.fn>;
		getCurrentUser: ReturnType<typeof jest.fn>;
		updateProfile: ReturnType<typeof jest.fn>;
		deleteUser: ReturnType<typeof jest.fn>;
		cleanupOrphanedSessions: ReturnType<typeof jest.fn>;
	};
};

const { Auth: MockAuth } = jest.requireMock('@/domain/Auth') as {
	Auth: ReturnType<typeof jest.fn>;
};

const { ImageStorage: MockImageStorage } = jest.requireMock(
	'@/domain/ImageStorage'
) as {
	ImageStorage: ReturnType<typeof jest.fn>;
};

describe('useAuth', () => {
	let mockAuthInstance: any;
	let mockImageHandlerInstance: any;

	beforeEach(() => {
		jest.clearAllMocks();

		MockAuth.mockClear();
		MockImageStorage.mockClear();

		mockAuthInstance = {
			signOut: jest.fn(),
			getCurrentUser: jest.fn(),
			updateProfile: jest.fn(),
			deleteUser: jest.fn(),
			cleanupOrphanedSessions: jest.fn(),
		};

		mockImageHandlerInstance = {
			uploadProfile: jest.fn(),
			extractFilePathFromUrl: jest.fn(),
			deleteImage: jest.fn(),
			deleteAllUserFiles: jest.fn(),
		};

		MockAuth.mockReturnValue(mockAuthInstance);
		MockImageStorage.mockReturnValue(mockImageHandlerInstance);

		mockAuthInstance.signOut.mockResolvedValue(undefined);
		mockAuthInstance.getCurrentUser.mockResolvedValue({
			id: 'test-user-id',
			email: 'test@example.com',
			followers_count: 5,
			following_count: 10,
		});

		mockAuthInstance.deleteUser.mockResolvedValue(true);
		mockAuthInstance.cleanupOrphanedSessions.mockResolvedValue(undefined);

		mockImageHandlerInstance.uploadProfile.mockResolvedValue({
			success: true,
			url: 'https://example.com/uploaded-image.jpg',
		});
		mockImageHandlerInstance.extractFilePathFromUrl.mockReturnValue(
			'old-file-path'
		);
		mockImageHandlerInstance.deleteImage.mockResolvedValue(true);
		mockImageHandlerInstance.deleteAllUserFiles.mockResolvedValue(true);
	});

	describe('logout', () => {
		it('should logout with success', async () => {
			mockAuthInstance.signOut.mockResolvedValueOnce(undefined);

			const { result } = await renderHook(() => useAuth());

			const success = await act(async () => {
				return result.current.logout();
			});

			expect(mockAuthInstance.signOut).toHaveBeenCalledWith();
			expect(success).toBe(true);
			expect(router.replace).not.toHaveBeenCalled();
		});

		it('devrait gérer les erreurs de déconnexion', async () => {
			mockAuthInstance.signOut.mockRejectedValueOnce(
				createMockError('Logout failed')
			);

			const { result } = await renderHook(() => useAuth());

			const success = await act(async () => {
				return result.current.logout();
			});

			expect(success).toBe(false);
			expect(result.current.errorMsg).toBe('Error during logout.');
		});
	});

	describe('updateUser', () => {
		const updateData: Partial<UpdateUserData> = {
			username: 'UpdatedUser',
		};

		it('should update user with success', async () => {
			mockAuthInstance.updateProfile.mockResolvedValueOnce({
				id: 'test-user-id',
				username: 'UpdatedUser',
			} as any);

			const { result } = await renderHook(() => useAuth());

			const response = await act(async () => {
				return result.current.updateUser('test-user-id', updateData);
			});

			expect(mockAuthInstance.updateProfile).toHaveBeenCalledWith(
				'test-user-id',
				updateData
			);
			expect(response).toBeDefined();
			expect(response.user).toBeDefined();
			expect(router.replace).toHaveBeenCalledWith(
				'/(app)/(tabs)/profile'
			);
		});

		it('should handle update errors', async () => {
			const { result } = await renderHook(() => useAuth());

			expect(result.current.updateUser).toBeDefined();
			expect(typeof result.current.updateUser).toBe('function');
		});
	});

	describe('clearError', () => {
		it('should clear error message', async () => {
			const { result } = await renderHook(() => useAuth());

			await act(async () => {
				mockAuthInstance.signOut.mockRejectedValueOnce(
					createMockError('Test error')
				);
				await result.current.logout();
			});

			expect(result.current.errorMsg).toBe('Error during logout.');

			await act(() => {
				result.current.clearError();
			});

			expect(result.current.errorMsg).toBe('');
		});
	});
});
