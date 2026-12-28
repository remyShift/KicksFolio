import { openClient, supabase } from '@/config/supabase/supabase';
import { createSupabaseAccounts } from '@/modules/account/infra/supabase-accounts';
import { createSupabaseProfiles } from '@/modules/account/infra/supabase-profiles';
import { createSupabaseSessions } from '@/modules/account/infra/supabase-sessions';
import { createSupabaseSearch } from '@/modules/catalog/infra/supabase-search';
import { createSupabaseItems } from '@/modules/collection/infra/supabase-items';
import { createSupabaseWishes } from '@/modules/collection/infra/supabase-wishes';
import { createSupabaseNotifications } from '@/modules/notifications/infra/supabase-notifications';
import { createSupabaseSharedCollections } from '@/modules/sharing/infra/supabase-shared-collections';
import { createSupabaseCollectors } from '@/modules/social/infra/supabase-collectors';
import { readPicture } from '@/platform/read-picture';
import { askAppleToken, openSignInPage } from '@/platform/sign-in-with';

export const createSupabaseBackend = () => ({
	openIssue: null,
	accounts: createSupabaseAccounts(supabase, {
		readPicture,
		openClient,
		askAppleToken,
		openSignInPage,
	}),
	profiles: createSupabaseProfiles(supabase, readPicture),
	sessions: createSupabaseSessions(supabase),
	search: createSupabaseSearch(supabase),
	items: createSupabaseItems(supabase, readPicture),
	wishes: createSupabaseWishes(supabase),
	sharedCollections: createSupabaseSharedCollections(supabase),
	collectors: createSupabaseCollectors(supabase),
	notifications: createSupabaseNotifications(supabase),
});
