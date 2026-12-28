import AsyncStorage from '@react-native-async-storage/async-storage';

import { createClient } from '@supabase/supabase-js';

import {
	SUPABASE_CONFIG,
	validateSupabaseConfig,
} from '@/config/supabase/supabase.config';

validateSupabaseConfig();

/** A client that keeps its session for itself, and forgets it. */
export const openClient = () =>
	createClient(SUPABASE_CONFIG.url || '', SUPABASE_CONFIG.anonKey || '', {
		auth: {
			persistSession: false,
			autoRefreshToken: false,
			detectSessionInUrl: false,
		},
	});

export const supabase = createClient(
	SUPABASE_CONFIG.url || '',
	SUPABASE_CONFIG.anonKey || '',
	{
		auth: {
			storage: AsyncStorage,
			...SUPABASE_CONFIG.options.auth,
		},
	}
);
