import { Dispatch, SetStateAction } from 'react';

import { User } from '@/types/user';

export interface AuthContextType {
	isLoading: boolean;
	user: User | null;
	setUser: Dispatch<SetStateAction<User | null>>;
	refreshUserData: () => Promise<void>;
	clearUserData: () => void;
	resetTokens: { access_token: string; refresh_token: string } | null;
	unreadNotificationCount: number;
	refreshNotifications: () => Promise<void>;
	updateNotificationPreferences: (
		preferences: Partial<{
			push_notifications_enabled: boolean;
			following_additions_enabled: boolean;
			new_followers_enabled: boolean;
		}>
	) => void;
}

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

export interface OAuthUserData {
	email: string;
	profile_picture?: string;
	provider: 'google' | 'apple';
}

export interface OAuthCompletionData {
	username: string;
	sneaker_size: number;
	profile_picture?: string;
}
