import type { Collector } from '@/modules/social';
import { ProfileUser } from '@/types/user';

export const toProfileUser = (collector: Collector): ProfileUser => ({
	id: collector.id,
	username: collector.username,
	profile_picture: collector.pictureUrl,
	instagram_username: collector.instagram ?? undefined,
	social_media_visibility: collector.instagram !== null,
	followers_count: collector.followers,
	following_count: collector.following,
});
