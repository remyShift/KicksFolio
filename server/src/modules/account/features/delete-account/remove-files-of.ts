import type { Files } from '../../../../kernel/files';

/** Before an account is deleted. A failure stops the deletion: nobody could find these files later. */
export const removeFilesOf =
	({
		files,
		pathsOf,
	}: {
		files: Pick<Files, 'remove'>;
		/** One for each kind of file that an account can have. */
		pathsOf: ((accountId: string) => Promise<string[]>)[];
	}) =>
	async (accountId: string) => {
		const paths = await Promise.all(pathsOf.map((find) => find(accountId)));
		await files.remove(paths.flat());
	};
