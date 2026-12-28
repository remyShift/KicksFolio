export interface UserData {
	email: string;
	password: string;
	confirmPassword: string;
	username: string;
	sneaker_size: number;
	profile_picture?: string;
}

export interface UpdateUserData {
	username?: string;
	sneaker_size?: number;
	profile_picture?: string;
	email?: string;
	instagram_username?: string;
	social_media_visibility?: boolean;
}
