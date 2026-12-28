import AsyncStorage from '@react-native-async-storage/async-storage';

import { FollowingUserWithSneakers } from '@/types/auth';
import { User } from '@/types/user';

/** What the screens show before the first answer of the backend. */
export const QUERY_CACHE_KEY = 'queries';

interface AppState {
	user: User | null;
	followingUsers: FollowingUserWithSneakers[] | null;
}

class StorageProvider {
	private async handleStorageOperation<T>(
		operation: Promise<T>,
		errorMessage: string
	): Promise<T> {
		return operation
			.then((result) => {
				return result;
			})
			.catch((error) => {
				throw new Error(`${errorMessage}: ${error}`);
			});
	}

	async setItem(key: string, value: any): Promise<void> {
		return this.handleStorageOperation(
			AsyncStorage.setItem(key, JSON.stringify(value)),
			`Error storing ${key}:`
		);
	}

	async getItem<T>(key: string): Promise<T | null> {
		return this.handleStorageOperation(
			AsyncStorage.getItem(key).then((value) =>
				value ? JSON.parse(value) : null
			),
			`Error retrieving ${key}:`
		);
	}

	async removeItem(key: string): Promise<void> {
		return this.handleStorageOperation(
			AsyncStorage.removeItem(key),
			`Error removing ${key}:`
		);
	}

	async clearSessionData(): Promise<void> {
		return this.handleStorageOperation(
			Promise.all([
				this.removeItem(QUERY_CACHE_KEY),
				this.removeItem('user'),
				this.removeItem('sneakers'),
				this.removeItem('wishlistSneakers'),
				this.removeItem('followingUsers'),
			]).then(() => void 0),
			'Error clearing session data:'
		);
	}

	async setUserData(user: User): Promise<void> {
		return this.setItem('user', user);
	}

	async setFollowingUsersData(
		followingUsers: FollowingUserWithSneakers[]
	): Promise<void> {
		return this.setItem('followingUsers', followingUsers);
	}

	async saveAppState(data: AppState): Promise<void> {
		const promises: Promise<void>[] = [];

		if (data.user) {
			promises.push(this.setUserData(data.user));
		}

		return this.handleStorageOperation(
			Promise.all(promises).then(() => undefined),
			'Error saving app state:'
		);
	}
}

export const storageProvider = new StorageProvider();
