import { UserInfo } from '@/types/user';

export interface AuthProviderInterface {
	getCurrentUser: () => Promise<UserInfo>;

	updateProfile: (
		userId: string,
		userData: Partial<UserInfo>
	) => Promise<UserInfo & { profile_picture_url?: string }>;

	deleteUser: (userId: string) => Promise<boolean>;
}

export class Auth {
	constructor(private readonly authProvider: AuthProviderInterface) {}

	getCurrentUser = async () => {
		return this.authProvider
			.getCurrentUser()
			.then((user) => {
				return user;
			})
			.catch((error) => {
				// Don't log error for PGRST116 (no rows) - it's expected for OAuth-only users
				if (error?.code !== 'PGRST116') {
					console.error(
						'❌ Auth.getCurrentUser: Error occurred:',
						error
					);
				}
				throw error;
			});
	};

	updateProfile = async (userId: string, userData: Partial<UserInfo>) => {
		return this.authProvider
			.updateProfile(userId, userData)
			.then((updatedUser) => {
				return updatedUser;
			})
			.catch((error) => {
				console.error('❌ Auth.updateProfile: Error occurred:', error);
				throw error;
			});
	};

	deleteUser = async (userId: string) => {
		return this.authProvider
			.deleteUser(userId)
			.then((result) => {
				return result;
			})
			.catch((error) => {
				console.error('❌ Auth.deleteUser: Error occurred:', error);
				throw error;
			});
	};
}
