import { useQueryClient } from '@tanstack/react-query';

const SHARED_COLLECTIONS = 'shared-collection';

export const sharedCollectionKey = (token: string) => [
	SHARED_COLLECTIONS,
	token,
];

/** To call when what a link shows may have changed. */
export function useRefreshSharedCollections() {
	const queryClient = useQueryClient();

	return () =>
		queryClient.invalidateQueries({ queryKey: [SHARED_COLLECTIONS] });
}
