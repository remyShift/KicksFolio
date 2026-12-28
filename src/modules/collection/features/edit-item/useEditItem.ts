import { useTranslation } from 'react-i18next';

import { useMutation } from '@tanstack/react-query';

import useToast from '@/hooks/ui/useToast';

import { changeItem } from '../../domain/changed-item';
import type { Item } from '../../domain/item';
import type { ItemDraft } from '../../domain/new-item';
import { useCollectionDependencies } from '../../shared/CollectionProvider';
import { useRefreshItems } from '../../shared/use-items';

/** Gives the item as it is saved, once the collection shows it. */
export function useEditItem(item: Item) {
	const { t } = useTranslation();
	const { accountId, items } = useCollectionDependencies();
	const refreshItems = useRefreshItems();
	const { showInfoToast, showSuccessToast, showErrorToast } = useToast();

	const { mutateAsync } = useMutation({
		mutationFn: async (draft: ItemDraft) => {
			if (!accountId) throw new Error('No account to edit for');
			return items.save(accountId, changeItem(item, draft));
		},
		onMutate: () =>
			showInfoToast(
				t('collection.messages.updating.title'),
				t('collection.messages.updating.description')
			),
		onSuccess: async (saved) => {
			await refreshItems();
			showSuccessToast(
				`♻️ ${saved.details.reference.model} ${t('collection.modal.form.success.updated')}`,
				t('collection.modal.form.success.updatedDescription')
			);
		},
		onError: () =>
			showErrorToast(
				t('collection.modal.form.errors.sneaker.error'),
				t('collection.modal.form.errors.sneaker.errorDescription')
			),
	});

	return mutateAsync;
}
