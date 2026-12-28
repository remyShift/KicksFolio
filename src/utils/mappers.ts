import { DbUser, SupabaseCountResult } from '@/types/database';
import { SearchUser } from '@/types/user';

export const mapSupabaseCount = (countResult: SupabaseCountResult): number => {
	if (countResult.error) return 0;
	const count = countResult.count;
	if (typeof count === 'string') return parseInt(count, 10) || 0;
	if (typeof count === 'number') return count;
	return 0;
};

export const mapDbUserToSearchUser = (
	dbUser: DbUser,
	followersCount: number,
	followingCount: number,
	isFollowing: boolean
): SearchUser => {
	return {
		id: dbUser.id,
		username: dbUser.username,
		profile_picture: dbUser.profile_picture,
		is_following: isFollowing,
		followers_count: followersCount,
		following_count: followingCount,
		instagram_username: dbUser.instagram_username || undefined,
		social_media_visibility: dbUser.social_media_visibility,
		sneakers: [],
	};
};
