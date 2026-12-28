import AsyncStorage from '@react-native-async-storage/async-storage';

import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const connect = (auth: object) => {
	if (!url || !anonKey) {
		throw new Error(
			'EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are required'
		);
	}
	return createClient(url, anonKey, {
		// The queries retry by themselves, and a change fails at once.
		db: { retry: false },
		auth: { detectSessionInUrl: false, ...auth },
	});
};

export const supabase = connect({ storage: AsyncStorage });

/** A client that keeps its session for itself, and forgets it. */
export const openClient = () =>
	connect({ persistSession: false, autoRefreshToken: false });
