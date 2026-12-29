/** Where the pictures are kept. A path never changes content: a new picture gets a new path. */
export type Files = {
	/** The public address of a file. */
	urlOf(path: string): string;
	save(path: string, content: Buffer): Promise<void>;
	/** Fine when a file is already gone. */
	remove(paths: string[]): Promise<void>;
};

/** Once nothing names them. A failure only leaves files behind, so the caller does not hear of it. */
export async function forgetFiles(
	files: Pick<Files, 'remove'>,
	paths: string[]
) {
	try {
		await files.remove(paths);
	} catch (error) {
		console.error(error);
	}
}
