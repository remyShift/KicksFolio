import { File, Paths } from 'expo-file-system';

/** The content of a picture of the device, or of the web. */
export async function readPicture(address: string): Promise<ArrayBuffer> {
	if (!address.startsWith('http')) return new File(address).arrayBuffer();

	const copy = await File.downloadFileAsync(
		address,
		new File(Paths.cache, `picture-${Date.now()}`),
		{ idempotent: true }
	);
	try {
		return await copy.arrayBuffer();
	} finally {
		copy.delete();
	}
}
