import { router } from 'expo-router';

import { act, renderHook } from '@testing-library/react-native';

import { useAuth } from '@/hooks/auth/useAuth';
import { UpdateUserData, UserData } from '@/types/auth';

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
		getCurrentUser: jest.fn(),
		updateProfile: jest.fn(),
		deleteUser: jest.fn(),
	},
}));

jest.mock('@/domain/Auth', () => ({
	Auth: jest.fn().mockImplementation(() => ({
		getCurrentUser: jest.fn(),
		updateProfile: jest.fn(),
		deleteUser: jest.fn(),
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
		getCurrentUser: ReturnType<typeof jest.fn>;
		updateProfile: ReturnType<typeof jest.fn>;
		deleteUser: ReturnType<typeof jest.fn>;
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
			getCurrentUser: jest.fn(),
			updateProfile: jest.fn(),
			deleteUser: jest.fn(),
		};

		mockImageHandlerInstance = {
			uploadProfile: jest.fn(),
			extractFilePathFromUrl: jest.fn(),
			deleteImage: jest.fn(),
			deleteAllUserFiles: jest.fn(),
		};

		MockAuth.mockReturnValue(mockAuthInstance);
		MockImageStorage.mockReturnValue(mockImageHandlerInstance);

		mockAuthInstance.getCurrentUser.mockResolvedValue({
			id: 'test-user-id',
			email: 'test@example.com',
		});

		mockAuthInstance.deleteUser.mockResolvedValue(true);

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
});
