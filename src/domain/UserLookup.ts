import { SearchUser, SearchUsersResponse } from '@/types/user';

export interface UserLookupInterface {
	search: (
		searchTerm: string,
		currentUserId: string,
		page?: number
	) => Promise<SearchUsersResponse>;
}

export class UserLookup {
	constructor(private readonly userLookupProxy: UserLookupInterface) {}

	search = async (
		searchTerm: string,
		currentUserId: string,
		page: number = 0
	) => {
		return this.userLookupProxy
			.search(searchTerm, currentUserId, page)
			.then((response) => {
				return response;
			})
			.catch((error) => {
				console.error('❌ UserLookup.search: Error occurred:', error);
				throw error;
			});
	};
}
