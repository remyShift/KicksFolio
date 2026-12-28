import { Session, User } from '@supabase/supabase-js';

import { UserInfo } from '@/types/user';

export interface OAuthResult {
	user: User;
	session: Session;
}

export interface AuthProviderInterface {
	signOut: () => Promise<void>;

	getCurrentUser: () => Promise<
		UserInfo & {
			followers_count: number;
			following_count: number;
		}
	>;

	updateProfile: (
		userId: string,
		userData: Partial<UserInfo>
	) => Promise<UserInfo & { profile_picture_url?: string }>;

	deleteUser: (userId: string) => Promise<boolean>;

	cleanupOrphanedSessions: () => Promise<void>;

	signInWithApple: () => Promise<OAuthResult>;

	signInWithGoogle: () => Promise<OAuthResult>;
}

export class Auth {
	constructor(private readonly authProvider: AuthProviderInterface) {}

	signOut = async () => {
		return this.authProvider
			.signOut()
			.then(() => {
				return true;
			})
			.catch((error) => {
				console.error('❌ Auth.signOut: Error occurred:', error);
				throw error;
			});
	};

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

	cleanupOrphanedSessions = async () => {
		return this.authProvider
			.cleanupOrphanedSessions()
			.then(() => {
				return true;
			})
			.catch((error) => {
				console.error(
					'❌ Auth.cleanupOrphanedSessions: Error occurred:',
					error
				);
				throw error;
			});
	};

	signInWithApple = async () => {
		return this.authProvider
			.signInWithApple()
			.then((result) => {
				return result;
			})
			.catch((error) => {
				console.error(
					'❌ Auth.signInWithApple: Error occurred:',
					error
				);
				throw error;
			});
	};

	signInWithGoogle = async () => {
		return this.authProvider
			.signInWithGoogle()
			.then((result) => {
				return result;
			})
			.catch((error) => {
				console.error(
					'❌ Auth.signInWithGoogle: Error occurred:',
					error
				);
				throw error;
			});
	};
}
