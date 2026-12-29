import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Profile, ProfileChanges } from '../domain/profiles';
import { useAccountDependencies } from './AccountProvider';

type MyAccount =
	| { status: 'loading' | 'signedOut' | 'unreachable' }
	/** Signed in with Google or Apple, without a profile yet. */
	| { status: 'unfinished' }
	| { status: 'signedIn'; profile: Profile };

const PROFILE_STALE_MS = 5 * 60 * 1000;

const profileKey = (accountId: string | null | undefined) => [
	'my-profile',
	accountId,
];

export function useMyAccount(): MyAccount {
	const { accountId, profiles } = useAccountDependencies();
	const { data: profile, errorUpdateCount } = useQuery({
		queryKey: profileKey(accountId),
		queryFn: accountId ? () => profiles.mine(accountId) : skipToken,
		// Many screens show it, and only this phone changes it.
		staleTime: PROFILE_STALE_MS,
		retry: 1,
	});

	if (accountId === null) return { status: 'signedOut' };
	if (profile) return { status: 'signedIn', profile };
	if (profile === null) return { status: 'unfinished' };
	// Another try is not a first load: the screens of a visitor would show.
	return { status: errorUpdateCount > 0 ? 'unreachable' : 'loading' };
}

/** Null until someone is signed in, with a profile. */
export function useMyProfile(): Profile | null {
	const account = useMyAccount();
	return account.status === 'signedIn' ? account.profile : null;
}

/** The screens show the new profile once it is done. */
export function useChangeProfile() {
	const { accountId, profiles } = useAccountDependencies();
	const refresh = useRefreshMyAccount();

	return async (changes: ProfileChanges) => {
		if (!accountId) throw new Error('No profile to change');
		await profiles.change(accountId, changes);
		await refresh();
	};
}

export function useEndSession() {
	const { accountId, sessions } = useAccountDependencies();
	const queryClient = useQueryClient();

	return async () => {
		await sessions.signOut();
		// A failed read must not greet the next sign in.
		queryClient.removeQueries({ queryKey: profileKey(accountId) });
	};
}

/** Reads my profile again. A failure keeps the last one, unless asked to throw. */
export function useRefreshMyAccount() {
	const { accountId } = useAccountDependencies();
	const queryClient = useQueryClient();

	return (options?: { throwOnError: boolean }) =>
		queryClient.invalidateQueries(
			{ queryKey: profileKey(accountId) },
			options
		);
}
