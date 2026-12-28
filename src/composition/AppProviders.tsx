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

import { AccountProvider, useMyProfile } from '@/modules/account';
import { CatalogProvider } from '@/modules/catalog';
import { CollectionProvider } from '@/modules/collection';
import { NotificationsProvider } from '@/modules/notifications';
import {
	SharingProvider,
	useRefreshSharedCollections,
} from '@/modules/sharing';
import { SocialProvider } from '@/modules/social';
import { OpenIssueProvider } from '@/support/bug-report/open-issue';
import { askForReviewFromTimeToTime } from '@/support/store-review';

import { createServerBackend } from './server-backend';
import { createSupabaseBackend } from './supabase-backend';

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

// Our own server when its address is given, until it replaces Supabase.
const serverUrl = process.env.EXPO_PUBLIC_SERVER_URL;
const {
	openIssue,
	accounts,
	profiles,
	sessions,
	search,
	items,
	wishes,
	sharedCollections,
	collectors,
	notifications,
} = serverUrl ? createServerBackend(serverUrl) : createSupabaseBackend();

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
				<OpenIssueProvider value={openIssue}>
					<SignedInProviders>{children}</SignedInProviders>
				</OpenIssueProvider>
			</AccountProvider>
		</PersistQueryClientProvider>
	);
}

/** The contexts that work for the account. */
function SignedInProviders({ children }: { children: ReactNode }) {
	const accountId = useMyProfile()?.id ?? null;
	useForgetOnSignOut(accountId);
	const refreshSharedCollections = useRefreshSharedCollections();

	return (
		<CollectionProvider
			accountId={accountId}
			items={items}
			wishes={wishes}
			onItemAdded={() => void askForReviewFromTimeToTime()}
			// One of my own links may be open.
			onItemsChanged={() => void refreshSharedCollections()}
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
