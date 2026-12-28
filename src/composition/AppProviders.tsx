import { type ReactNode, useEffect, useRef } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import Constants from 'expo-constants';

import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import {
	defaultShouldDehydrateQuery,
	MutationCache,
	type Query,
	QueryCache,
	QueryClient,
} from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';

import { openClient, supabase } from '@/config/supabase/supabase';
import { useSession } from '@/contexts/authContext';
import { AccountProvider } from '@/modules/account';
import { createSupabaseAccounts } from '@/modules/account/infra/supabase-accounts';
import { createSupabaseProfiles } from '@/modules/account/infra/supabase-profiles';
import { createSupabaseSessions } from '@/modules/account/infra/supabase-sessions';
import { CatalogProvider } from '@/modules/catalog';
import { createSupabaseSearch } from '@/modules/catalog/infra/supabase-search';
import { CollectionProvider } from '@/modules/collection';
import { createSupabaseItems } from '@/modules/collection/infra/supabase-items';
import { createSupabaseWishes } from '@/modules/collection/infra/supabase-wishes';
import { NotificationsProvider } from '@/modules/notifications';
import { createSupabaseNotifications } from '@/modules/notifications/infra/supabase-notifications';
import { SharingProvider } from '@/modules/sharing';
import { createSupabaseSharedCollections } from '@/modules/sharing/infra/supabase-shared-collections';
import { SocialProvider } from '@/modules/social';
import { createSupabaseCollectors } from '@/modules/social/infra/supabase-collectors';
import { readPicture } from '@/platform/read-picture';
import { askAppleToken, openSignInPage } from '@/platform/sign-in-with';
import { askForReviewFromTimeToTime } from '@/support/store-review';

// The one place where a failed read or write is logged.
function logError(error: Error) {
	// eslint-disable-next-line no-console
	console.error(error);
}

export const QUERY_CACHE_KEY = 'queries';

const queryClient = new QueryClient({
	queryCache: new QueryCache({ onError: logError }),
	mutationCache: new MutationCache({ onError: logError }),
	// Kept as long as the stored copy, otherwise it would be dropped from it.
	defaultOptions: { queries: { gcTime: Infinity } },
});

const persistOptions = {
	persister: createAsyncStoragePersister({
		storage: AsyncStorage,
		key: QUERY_CACHE_KEY,
	}),
	maxAge: Infinity,
	// A new version may read other shapes, so it starts from an empty copy.
	buster: Constants.expoConfig?.version ?? '',
	dehydrateOptions: {
		// What is dropped with its screen never reaches the disk.
		shouldDehydrateQuery: (query: Query) =>
			query.gcTime > 0 && defaultShouldDehydrateQuery(query),
	},
};

const accounts = createSupabaseAccounts(supabase, {
	readPicture,
	openClient,
	askAppleToken,
	openSignInPage,
});
const profiles = createSupabaseProfiles(supabase, readPicture);
const sessions = createSupabaseSessions(supabase);
const search = createSupabaseSearch(supabase);
const items = createSupabaseItems(supabase, readPicture);
const wishes = createSupabaseWishes(supabase);
const sharedCollections = createSupabaseSharedCollections(supabase);
const collectors = createSupabaseCollectors(supabase);
const notifications = createSupabaseNotifications(supabase);

/** Copies of personal data that the versions up to 1.1.0 left on the phone. */
const OLD_KEYS = ['user', 'sneakers', 'wishlistSneakers', 'followingUsers'];

/** Forgets everything when the account signs out. */
function useForgetOnSignOut(accountId: string | null) {
	const lastAccountId = useRef(accountId);

	useEffect(() => {
		if (lastAccountId.current && lastAccountId.current !== accountId) {
			queryClient.clear();
		}
		lastAccountId.current = accountId;
	}, [accountId]);
}

export function AppProviders({ children }: { children: ReactNode }) {
	useEffect(() => {
		AsyncStorage.multiRemove(OLD_KEYS).catch(logError);
	}, []);

	return (
		<PersistQueryClientProvider
			client={queryClient}
			persistOptions={persistOptions}
		>
			<AccountProvider
				accounts={accounts}
				profiles={profiles}
				sessions={sessions}
			>
				<SignedInProviders>{children}</SignedInProviders>
			</AccountProvider>
		</PersistQueryClientProvider>
	);
}

/** The contexts that work for the account. */
function SignedInProviders({ children }: { children: ReactNode }) {
	const { user } = useSession();
	const accountId = user?.id ?? null;
	useForgetOnSignOut(accountId);

	return (
		<CollectionProvider
			accountId={accountId}
			items={items}
			wishes={wishes}
			onItemAdded={() => void askForReviewFromTimeToTime()}
		>
			<SharingProvider
				accountId={accountId}
				sharedCollections={sharedCollections}
			>
				<SocialProvider accountId={accountId} collectors={collectors}>
					<NotificationsProvider
						accountId={accountId}
						notifications={notifications}
					>
						<CatalogProvider search={search}>
							{children}
						</CatalogProvider>
					</NotificationsProvider>
				</SocialProvider>
			</SharingProvider>
		</CollectionProvider>
	);
}
