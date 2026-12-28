import { useMyAccount, useRefreshMyAccount } from '@/modules/account';
import type { User } from '@/types/user';

/** The account, in the shape that the older screens read. */
export function useSession() {
	const account = useMyAccount();
	const refreshUserData = useRefreshMyAccount();

	return {
		isLoading: account.status === 'loading',
		user: account.status === 'signedIn' ? toUser(account.profile) : null,
		refreshUserData,
	};
}

type SignedIn = Extract<
	ReturnType<typeof useMyAccount>,
	{ status: 'signedIn' }
>;

const toUser = (profile: SignedIn['profile']): User => ({
	id: profile.id,
	email: profile.email,
	username: profile.username,
	sneaker_size: profile.size,
	profile_picture: profile.pictureUrl,
	instagram_username: profile.instagram ?? undefined,
	social_media_visibility: profile.isInstagramVisible,
});
