import { useTranslation } from 'react-i18next';

import { useMutation } from '@tanstack/react-query';

import useToast from '@/hooks/ui/useToast';

import { type ItemDraft, toNewItem } from '../../domain/new-item';
import { useCollectionDependencies } from '../../shared/CollectionProvider';
import { useRefreshItems } from '../../shared/use-items';

/** Gives the added item, once the collection shows it. */
export function useAddItem() {
	const { t } = useTranslation();
	const { accountId, items, onItemAdded } = useCollectionDependencies();
	const refreshItems = useRefreshItems();
	const { showInfoToast, showSuccessToast, showErrorToast } = useToast();

	const { mutateAsync } = useMutation({
		mutationFn: async (draft: ItemDraft) => {
			if (!accountId) throw new Error('No account to add to');
			return items.add(accountId, toNewItem(draft));
		},
		onMutate: () =>
			showInfoToast(
				t('collection.messages.adding.title'),
				t('collection.messages.adding.description')
			),
		onSuccess: async (item) => {
			await refreshItems();
			showSuccessToast(
				`➕ ${item.details.reference.model} ${t('collection.modal.form.success.added')}`,
				t('collection.modal.form.success.addedDescription')
			);
			onItemAdded(item);
		},
		onError: () =>
			showErrorToast(
				t('collection.modal.form.errors.sneaker.error'),
				t('collection.modal.form.errors.sneaker.errorDescription')
			),
	});

	return mutateAsync;
}
