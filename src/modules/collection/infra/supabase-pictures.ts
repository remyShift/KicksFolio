import type { SupabaseClient } from '@supabase/supabase-js';

/** Reads a picture of the device, or downloads it. */
export type ReadPicture = (address: string) => Promise<ArrayBuffer>;

type StoredPicture = { id: string; uri: string };

export async function upload(
	supabase: SupabaseClient,
	{
		bucket,
		path,
		content,
	}: {
		bucket: 'sneakers' | 'sneakers-reference';
		path: string;
		content: ArrayBuffer;
	}
): Promise<StoredPicture> {
	const files = supabase.storage.from(bucket);
	const { error } = await files.upload(path, content, {
		contentType: 'image/jpeg',
	});

	if (error) throw error;
	return { id: path, uri: files.getPublicUrl(path).data.publicUrl };
}
