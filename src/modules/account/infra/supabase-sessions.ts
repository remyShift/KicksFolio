import {
	isAuthRetryableFetchError,
	type SupabaseClient,
} from '@supabase/supabase-js';

import type { Sessions } from '../domain/sessions';

export function createSupabaseSessions({ auth }: SupabaseClient): Sessions {
	/** Whether someone is signed in, when the client only says that it has no session. */
	const isUnreachable = async () => {
		const { error } = await auth.getSession();
		return isAuthRetryableFetchError(error);
	};

	return {
		follow: (onChange) => {
			let hasChanged = false;
			const { data } = auth.onAuthStateChange((event, session) => {
				if (event !== 'INITIAL_SESSION') hasChanged = true;
				const user = session?.user;
				if (user && !user.is_anonymous) {
					return onChange({ accountId: user.id });
				}
				if (user || event !== 'INITIAL_SESSION') {
					return onChange('nobody');
				}
				// Later, because the client waits for the end of this callback.
				setTimeout(async () => {
					const first = (await isUnreachable())
						? 'unreachable'
						: 'nobody';
					// Someone may have signed in since.
					if (!hasChanged) onChange(first);
				});
			});
			return () => data.subscription.unsubscribe();
		},

		signOut: async () => {
			const { error } = await auth.signOut();
			if (error) throw error;
		},
	};
}
