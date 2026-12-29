import { useTranslation } from 'react-i18next';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { failureMessage } from '@/platform/unreachable';
import { toast } from '@/ui/toast';

import { useCollectionDependencies } from './CollectionProvider';

const wishesKey = (accountId: string | null) => ['wishes', accountId];

/** The wishes of the signed-in account. The only copy the app keeps. */
export function useWishes() {
	const { accountId, wishes } = useCollectionDependencies();

	return useQuery({
		queryKey: wishesKey(accountId),
		queryFn: () => (accountId ? wishes.list(accountId) : []),
		enabled: accountId !== null,
	});
}

/** Call `mutate(true)` to wish the reference, `mutate(false)` to stop. */
export function useSetWished(referenceId: string) {
	const { accountId, wishes } = useCollectionDependencies();
	const queryClient = useQueryClient();
	const { t } = useTranslation();

	return useMutation({
		mutationFn: async (wished: boolean) => {
			if (!accountId) throw new Error('No account to wish for');
			await (wished
				? wishes.add(accountId, referenceId)
				: wishes.remove(accountId, referenceId));
		},
		onSuccess: (_, wished) => {
			const message = `social.wishlist.messages.${wished ? 'added' : 'removed'}`;
			toast.success(t(`${message}.title`), t(`${message}.description`));
			// Returned so that the mutation stays pending until the list is fresh.
			return queryClient.invalidateQueries({
				queryKey: wishesKey(accountId),
			});
		},
		onError: (error) => {
			toast.error(
				t('social.wishlist.messages.error.title'),
				t(
					failureMessage(
						error,
						'social.wishlist.messages.error.description'
					)
				)
			);
		},
	});
}
