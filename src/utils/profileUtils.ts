import type { Collector } from '@/modules/social';
import { ProfileUser, User } from '@/types/user';

export const toProfileUser = (collector: Collector): ProfileUser => ({
	id: collector.id,
	username: collector.username,
	profile_picture: collector.pictureUrl,
	instagram_username: collector.instagram ?? undefined,
	social_media_visibility: collector.instagram !== null,
	followers_count: collector.followers,
	following_count: collector.following,
});

export const isProfileComplete = (user: User | any): boolean => {
	if (!user) return false;

	const hasDefaultUsername =
		user.username && user.username.startsWith('user_');

	if (hasDefaultUsername) {
		return false;
	}

	return !!(user.username && user.sneaker_size && user.sneaker_size > 0);
};

export const extractOAuthData = (user: any) => {
	const provider = user.app_metadata?.provider || 'email';
	let profilePicture = '';

	if (provider === 'apple') {
		const appleIdentity = user.identities?.find(
			(identity: any) => identity.provider === 'apple'
		);
		const identityData = appleIdentity?.identity_data;

		profilePicture =
			user.user_metadata?.avatar_url ||
			identityData?.picture ||
			user.user_metadata?.picture ||
			'';
	} else if (provider === 'google') {
		profilePicture =
			user.user_metadata?.picture || user.user_metadata?.avatar_url || '';
	}

	return {
		email: user.email || '',
		profile_picture: profilePicture,
		provider,
	};
};
