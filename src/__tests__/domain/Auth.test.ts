import { Auth, AuthProviderInterface } from '@/domain/Auth';

import { mockSupabaseUser } from './authSetup';

describe('Auth', () => {
	let mockAuthProvider: AuthProviderInterface;
	let auth: Auth;

	beforeEach(() => {
		jest.spyOn(console, 'error').mockImplementation(() => {});

		mockAuthProvider = {
			signOut: jest.fn(),
			getCurrentUser: jest.fn(),
			updateProfile: jest.fn(),
			deleteUser: jest.fn(),
			cleanupOrphanedSessions: jest.fn(),
			signInWithApple: jest.fn(),
			signInWithGoogle: jest.fn(),
		};

		auth = new Auth(mockAuthProvider);
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	describe('signOut', () => {
		it('should sign out and return true', async () => {
			(mockAuthProvider.signOut as any).mockResolvedValue(undefined);

			const result = await auth.signOut();

			expect(mockAuthProvider.signOut).toHaveBeenCalled();
			expect(result).toBe(true);
		});

		it('should log the error and rethrow in case of failure', async () => {
			const error = new Error('Sign out failed');
			(mockAuthProvider.signOut as any).mockRejectedValue(error);

			await expect(auth.signOut()).rejects.toThrow('Sign out failed');

			expect(console.error).toHaveBeenCalledWith(
				'❌ Auth.signOut: Error occurred:',
				error
			);
		});
	});

	describe('getCurrentUser', () => {
		it('should return the current user', async () => {
			const expectedUser = {
				id: 'test-user-id',
				followers_count: 5,
				following_count: 10,
			};

			(mockAuthProvider.getCurrentUser as any).mockResolvedValue(
				expectedUser
			);

			const result = await auth.getCurrentUser();

			expect(mockAuthProvider.getCurrentUser).toHaveBeenCalled();
			expect(result.id).toBe('test-user-id');
			expect(result.followers_count).toBe(5);
			expect(result.following_count).toBe(10);
		});

		it('should log the error and rethrow in case of failure', async () => {
			const error = new Error('User not found');
			(mockAuthProvider.getCurrentUser as any).mockRejectedValue(error);

			await expect(auth.getCurrentUser()).rejects.toThrow(
				'User not found'
			);

			expect(console.error).toHaveBeenCalledWith(
				'❌ Auth.getCurrentUser: Error occurred:',
				error
			);
		});
	});

	describe('updateProfile', () => {
		it('should update the profile with success', async () => {
			const userId = 'test-user-id';
			const userData = { username: 'UpdatedUser' };
			const expectedResult = { id: userId, username: 'UpdatedUser' };

			(mockAuthProvider.updateProfile as any).mockResolvedValue(
				expectedResult
			);

			const result = await auth.updateProfile(userId, userData);

			expect(mockAuthProvider.updateProfile).toHaveBeenCalledWith(
				userId,
				userData
			);
			expect(result.username).toBe('UpdatedUser');
		});

		it('should log the error and rethrow in case of failure', async () => {
			const error = new Error('Update failed');
			(mockAuthProvider.updateProfile as any).mockRejectedValue(error);

			await expect(
				auth.updateProfile('test-user-id', { username: 'UpdatedUser' })
			).rejects.toThrow('Update failed');

			expect(console.error).toHaveBeenCalledWith(
				'❌ Auth.updateProfile: Error occurred:',
				error
			);
		});
	});

	describe('deleteUser', () => {
		it('should delete the user with success', async () => {
			const userId = 'test-user-id';
			(mockAuthProvider.deleteUser as any).mockResolvedValue(true);

			const result = await auth.deleteUser(userId);

			expect(mockAuthProvider.deleteUser).toHaveBeenCalledWith(userId);
			expect(result).toBe(true);
		});

		it('should log the error and rethrow in case of failure', async () => {
			const error = new Error('Delete failed');
			(mockAuthProvider.deleteUser as any).mockRejectedValue(error);

			await expect(auth.deleteUser('test-user-id')).rejects.toThrow(
				'Delete failed'
			);

			expect(console.error).toHaveBeenCalledWith(
				'❌ Auth.deleteUser: Error occurred:',
				error
			);
		});
	});

	describe('cleanupOrphanedSessions', () => {
		it('should clean up orphaned sessions with success', async () => {
			(mockAuthProvider.cleanupOrphanedSessions as any).mockResolvedValue(
				undefined
			);

			const result = await auth.cleanupOrphanedSessions();

			expect(mockAuthProvider.cleanupOrphanedSessions).toHaveBeenCalled();
			expect(result).toBe(true);
		});

		it('should log the error and rethrow in case of failure', async () => {
			const error = new Error('Cleanup failed');
			(mockAuthProvider.cleanupOrphanedSessions as any).mockRejectedValue(
				error
			);

			await expect(auth.cleanupOrphanedSessions()).rejects.toThrow(
				'Cleanup failed'
			);

			expect(console.error).toHaveBeenCalledWith(
				'❌ Auth.cleanupOrphanedSessions: Error occurred:',
				error
			);
		});
	});
});
