import { Sneaker } from './sneaker';

export type User = {
	id: string;
	email: string;
	password: string;
	username: string;
	sneaker_size: number;
	created_at: string;
	updated_at: string;
	followers: User[];
	sneakers: Sneaker[];
	profile_picture: string;
	instagram_username?: string;
	social_media_visibility?: boolean;
	followers_count?: number;
	following_count?: number;
	is_anonymous?: boolean;
	notification_preferences?: {
		push_notifications_enabled: boolean;
		following_additions_enabled: boolean;
		new_followers_enabled: boolean;
	};
};

export interface SearchUser {
	id: string;
	username: string;
	profile_picture: string | null;
	is_following: boolean;
	followers_count: number;
	following_count: number;
	instagram_username?: string;
	social_media_visibility?: boolean;
	sneakers: Sneaker[];
}

/** What the top of a profile needs. The counts are missing when they are not known. */
export type ProfileUser = {
	id: string;
	username: string;
	profile_picture: string | null;
	is_following?: boolean;
	followers_count?: number;
	following_count?: number;
	instagram_username?: string;
	social_media_visibility?: boolean;
};

export interface SearchUsersResponse {
	users: SearchUser[];
	hasMore: boolean;
	totalCount: number;
}

export interface UserInfo {
	id: string;
	email: string;
	username: string;
	sneaker_size: number;
	profile_picture?: string;
	created_at: string;
	updated_at: string;
	instagram_username?: string;
	social_media_visibility?: boolean;
}

export interface FollowingUser extends SearchUser {
	followed_at: string;
}
