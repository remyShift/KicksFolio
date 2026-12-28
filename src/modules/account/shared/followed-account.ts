import { useEffect, useState } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Sessions } from '../domain/sessions';

const STORAGE_KEY = 'account-id';

/** A phone that cannot store it only opens more slowly. */
const ignore = () => null;

/**
 * Who is signed in: null for nobody, undefined until it is known. The last
 * account is shown while the backend cannot be reached.
 */
export function useFollowedAccount(sessions: Sessions) {
	const [accountId, setAccountId] = useState<string | null>();

	useEffect(() => {
		const last = AsyncStorage.getItem(STORAGE_KEY).catch(ignore);
		let hasAnswer = false;

		void last.then((lastId) => {
			if (lastId && !hasAnswer) setAccountId(lastId);
		});

		return sessions.follow((session) => {
			if (session === 'unreachable') {
				void last.then((lastId) => {
					if (!hasAnswer) setAccountId(lastId);
				});
				return;
			}
			hasAnswer = true;
			if (session === 'nobody') {
				setAccountId(null);
				void AsyncStorage.removeItem(STORAGE_KEY).catch(ignore);
			} else {
				setAccountId(session.accountId);
				void AsyncStorage.setItem(STORAGE_KEY, session.accountId).catch(
					ignore
				);
			}
		});
	}, [sessions]);

	return accountId;
}
