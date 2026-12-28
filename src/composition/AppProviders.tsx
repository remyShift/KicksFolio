import type { ReactNode } from 'react';

import {
	MutationCache,
	QueryCache,
	QueryClient,
	QueryClientProvider,
} from '@tanstack/react-query';

import { supabase } from '@/config/supabase/supabase';
import { useSession } from '@/contexts/authContext';
import { CollectionProvider } from '@/modules/collection';
import { createSupabaseWishes } from '@/modules/collection/infra/supabase-wishes';

// The one place where a failed read or write is logged.
function logError(error: Error) {
	// eslint-disable-next-line no-console
	console.error(error);
}

const queryClient = new QueryClient({
	queryCache: new QueryCache({ onError: logError }),
	mutationCache: new MutationCache({ onError: logError }),
});

const wishes = createSupabaseWishes(supabase);

export function AppProviders({ children }: { children: ReactNode }) {
	const { user } = useSession();

	return (
		<QueryClientProvider client={queryClient}>
			<CollectionProvider accountId={user?.id ?? null} wishes={wishes}>
				{children}
			</CollectionProvider>
		</QueryClientProvider>
	);
}
