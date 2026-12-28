import type { SupabaseClient } from '@supabase/supabase-js';

/** The pictures of the profiles, each account in a folder of its own. */
export function profilePictures(
	supabase: SupabaseClient,
	readPicture: (address: string) => Promise<ArrayBuffer>
) {
	const files = supabase.storage.from('profiles');

	return {
		/** Gives the address of the stored copy. */
		save: async (accountId: string, pictureUri: string) => {
			const path = `${accountId}/${Date.now()}.jpg`;
			const { error } = await files.upload(
				path,
				await readPicture(pictureUri),
				{ contentType: 'image/jpeg' }
			);
			if (error) throw error;
			return files.getPublicUrl(path).data.publicUrl;
		},

		/** Leaves alone what is not in the folder of the account, as a picture of Google. */
		remove: async (accountId: string, url: string | null) => {
			const name = url?.split(`/profiles/${accountId}/`)[1];
			if (!name) return;
			const { error } = await files.remove([`${accountId}/${name}`]);
			if (error) throw error;
		},
	};
}
