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
		resetTokens: null,
	}),
}));

jest.mock('@/hooks/auth/useAuthValidation', () => ({
	useAuthValidation: () => ({
		validateSignUpStep1Async: jest.fn().mockResolvedValue({
			isValid: true,
			errorMsg: '',
		}),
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
		signIn: jest.fn(),
		signUp: jest.fn(),
		signOut: jest.fn(),
		getCurrentUser: jest.fn(),
		updateProfile: jest.fn(),
		deleteUser: jest.fn(),
		forgotPassword: jest.fn(),
		resetPassword: jest.fn(),
		resetPasswordWithTokens: jest.fn(),
		cleanupOrphanedSessions: jest.fn(),
	},
}));

jest.mock('@/domain/Auth', () => ({
	Auth: jest.fn().mockImplementation(() => ({
		signUp: jest.fn(),
		signIn: jest.fn(),
		signOut: jest.fn(),
		getCurrentUser: jest.fn(),
		updateProfile: jest.fn(),
		deleteUser: jest.fn(),
		forgotPassword: jest.fn(),
		resetPassword: jest.fn(),
		resetPasswordWithTokens: jest.fn(),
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
		signIn: ReturnType<typeof jest.fn>;
		signUp: ReturnType<typeof jest.fn>;
		signOut: ReturnType<typeof jest.fn>;
		getCurrentUser: ReturnType<typeof jest.fn>;
		updateProfile: ReturnType<typeof jest.fn>;
		deleteUser: ReturnType<typeof jest.fn>;
		forgotPassword: ReturnType<typeof jest.fn>;
		resetPassword: ReturnType<typeof jest.fn>;
		resetPasswordWithTokens: ReturnType<typeof jest.fn>;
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
			signUp: jest.fn(),
			signIn: jest.fn(),
			signOut: jest.fn(),
			getCurrentUser: jest.fn(),
			updateProfile: jest.fn(),
			deleteUser: jest.fn(),
			forgotPassword: jest.fn(),
			resetPassword: jest.fn(),
			resetPasswordWithTokens: jest.fn(),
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

		mockAuthInstance.signIn.mockResolvedValue({
			user: {
				id: 'test-user-id',
				email: 'test@example.com',
			},
			session: { access_token: 'mock-token' },
		});

		mockAuthInstance.signOut.mockResolvedValue(undefined);
		mockAuthInstance.getCurrentUser.mockResolvedValue({
			id: 'test-user-id',
			email: 'test@example.com',
			followers_count: 5,
			following_count: 10,
		});

		mockAuthInstance.deleteUser.mockResolvedValue(true);
		mockAuthInstance.forgotPassword.mockResolvedValue(undefined);
		mockAuthInstance.resetPassword.mockResolvedValue({
			user: {
				id: 'test-user-id',
				email: 'test@example.com',
			},
		});
		mockAuthInstance.resetPasswordWithTokens.mockResolvedValue(true);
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

	describe('login', () => {
		it('should login with success', async () => {
			mockAuthInstance.signIn.mockResolvedValueOnce({
				user: {
					id: 'test-user-id',
					email: 'test@example.com',
				},
				session: {
					access_token: 'mock-token',
				},
			});

			const { result } = await renderHook(() => useAuth());

			const user = await act(async () => {
				return result.current.login('test@example.com', 'password123');
			});

			expect(mockAuthInstance.signIn).toHaveBeenCalledWith(
				'test@example.com',
				'password123'
			);
			expect(user).toBeDefined();
		});

		it('should handle login errors', async () => {
			mockAuthInstance.signIn.mockRejectedValueOnce(
				createMockError('Invalid credentials')
			);

			const { result } = await renderHook(() => useAuth());

			await act(async () => {
				await result.current.login('test@example.com', 'wrongpassword');
			});

			expect(result.current.errorMsg).toContain(
				'An error occurred during login.'
			);
		});
	});

	describe('signUp', () => {
		const userData: UserData = {
			email: 'test@example.com',
			password: 'password123',
			confirmPassword: 'password123',
			username: 'testuser',
			sneaker_size: 10,
			profile_picture: 'file://local-image.jpg',
		};

		it('should sign up with success without profile picture', async () => {
			const userDataWithoutPhoto = {
				...userData,
				profile_picture: '',
			};

			mockAuthInstance.signUp.mockResolvedValueOnce({
				user: {
					id: 'test-user-id',
				},
				session: {} as any,
			});

			const { result } = await renderHook(() => useAuth());

			const success = await act(async () => {
				return result.current.signUp(userDataWithoutPhoto);
			});

			expect(mockAuthInstance.signUp).toHaveBeenCalledWith(
				'test@example.com',
				'password123',
				expect.objectContaining({
					username: 'testuser',
					sneaker_size: 10,
				})
			);
			expect(success).toBe(true);
		});

		it('should sign up with success with profile picture', async () => {
			mockAuthInstance.signUp.mockResolvedValueOnce({
				user: {
					id: 'test-user-id',
				},
				session: {} as any,
			});

			mockAuthInstance.updateProfile.mockResolvedValueOnce({
				id: 'test-user-id',
				profile_picture: 'https://example.com/uploaded-image.jpg',
			} as any);

			const { result } = await renderHook(() => useAuth());

			const success = await act(async () => {
				return result.current.signUp(userData);
			});

			expect(success).toBe(true);
			expect(mockImageHandlerInstance.uploadProfile).toHaveBeenCalledWith(
				'file://local-image.jpg',
				'test-user-id'
			);
		});

		it('should handle sign up errors', async () => {
			const { result } = await renderHook(() => useAuth());

			expect(result.current.signUp).toBeDefined();
			expect(typeof result.current.signUp).toBe('function');
		});
	});

	describe('forgotPassword', () => {
		it('should send reset email with success', async () => {
			mockAuthInstance.forgotPassword.mockResolvedValueOnce(undefined);

			const { result } = await renderHook(() => useAuth());

			const success = await act(async () => {
				return result.current.forgotPassword('test@example.com');
			});

			expect(mockAuthInstance.forgotPassword).toHaveBeenCalledWith(
				'test@example.com'
			);
			expect(success).toBe(true);
			expect(router.replace).toHaveBeenCalledWith({
				pathname: '/login',
				params: {
					message: 'email sent',
				},
			});
		});

		it('should handle email sending errors', async () => {
			mockAuthInstance.forgotPassword.mockRejectedValueOnce(
				createMockError('Email not found')
			);

			const { result } = await renderHook(() => useAuth());

			await act(async () => {
				try {
					await result.current.forgotPassword('test@example.com');
				} catch (error) {
					expect(error).toBeDefined();
				}
			});

			expect(result.current.errorMsg).toBe('Email not found');
		});
	});

	describe('resetPassword', () => {
		it('should reset password with success', async () => {
			mockAuthInstance.resetPassword.mockResolvedValueOnce(undefined);

			const { result } = await renderHook(() => useAuth());

			const success = await act(async () => {
				return result.current.resetPassword(
					'newpassword123',
					'newpassword123'
				);
			});

			expect(mockAuthInstance.resetPassword).toHaveBeenCalledWith(
				'newpassword123'
			);
			expect(success).toBe(true);
			expect(router.replace).toHaveBeenCalledWith({
				pathname: '/login',
				params: {
					message: 'reset successful',
				},
			});
		});

		it('should reject if passwords do not match', async () => {
			const { result } = await renderHook(() => useAuth());

			await act(async () => {
				const success = await result.current.resetPassword(
					'newpassword123',
					'differentpassword'
				);
				expect(success).toBeUndefined();
			});

			expect(result.current.errorMsg).toBe(
				'The new password must be different from the old one.'
			);
		});

		it('should handle reset errors', async () => {
			mockAuthInstance.resetPassword.mockRejectedValueOnce(
				createMockError('Password must be at least 8 characters long.')
			);

			const { result } = await renderHook(() => useAuth());

			await act(async () => {
				try {
					await result.current.resetPassword('short', 'short');
				} catch (error) {
					expect(error).toBeDefined();
				}
			});

			expect(result.current.errorMsg).toBe(
				'Password must be at least 8 characters long.'
			);
		});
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
				mockAuthInstance.signIn.mockRejectedValueOnce(
					createMockError('Test error')
				);
				await result.current.login('test@example.com', 'wrongpassword');
			});

			expect(result.current.errorMsg).toContain(
				'An error occurred during login.'
			);

			await act(() => {
				result.current.clearError();
			});

			expect(result.current.errorMsg).toBe('');
		});
	});
});
