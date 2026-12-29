import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useMutation } from '@tanstack/react-query';

import { failureMessage } from '@/platform/unreachable';
import { toast } from '@/ui/toast';

import { useCollectionDependencies } from '../../shared/CollectionProvider';
import { useRefreshItems } from '../../shared/use-items';

type Removal = { itemId: string; onRemoved?: () => void };

/** Asks for confirmation, then removes the item. */
export function useRemoveItem() {
	const { t } = useTranslation();
	const { accountId, items } = useCollectionDependencies();
	const refreshItems = useRefreshItems();

	const { mutate } = useMutation({
		mutationFn: async ({ itemId }: Removal) => {
			if (!accountId) throw new Error('No account to remove from');
			await items.remove(accountId, itemId);
		},
		onMutate: () =>
			toast.info(
				t('collection.messages.deleting.title'),
				t('collection.messages.deleting.description')
			),
		onSuccess: async (_, { onRemoved }) => {
			await refreshItems();
			onRemoved?.();
			// `onRemoved` may close a sheet that shows its own toasts: once it is
			// gone, this one goes to the screen below.
			setTimeout(() =>
				toast.success(
					t('collection.messages.deleted.title'),
					t('collection.messages.deleted.description')
				)
			);
		},
		onError: (error) =>
			toast.error(
				t('collection.messages.deletionFailed.title'),
				t(
					failureMessage(
						error,
						'collection.messages.deletionFailed.description'
					)
				)
			),
	});

	return (itemId: string, onRemoved?: () => void) =>
		Alert.alert(
			t('alert.titles.deleteSneaker'),
			t('alert.descriptions.deleteSneaker'),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{
					text: t('alert.choices.delete'),
					style: 'destructive',
					onPress: () => mutate({ itemId, onRemoved }),
				},
			]
		);
}
