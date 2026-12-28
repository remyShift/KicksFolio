export type User = {
	id: string;
	email: string;
	username: string;
	sneaker_size: number;
	profile_picture: string | null;
	instagram_username?: string;
	social_media_visibility?: boolean;
};

/** What the top of a profile needs. The counts are missing when they are not known. */
export type ProfileUser = {
	id: string;
	username: string;
	profile_picture: string | null;
	followers_count?: number;
	following_count?: number;
	instagram_username?: string;
	social_media_visibility?: boolean;
};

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
