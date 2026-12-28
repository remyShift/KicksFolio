import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useSneakerAPI } from '@/components/ui/modals/SneakersModal/hooks/useSneakerAPI';
import { useSession } from '@/contexts/authContext';
import useToast from '@/hooks/ui/useToast';

/** Asks for confirmation, then deletes. */
export function useSneakerDeletion() {
	const { t } = useTranslation();
	const { showSuccessToast, showErrorToast, showInfoToast } = useToast();
	const { refreshUserData } = useSession();
	const { handleSneakerDelete } = useSneakerAPI();

	const deleteSneaker = async (id: string) => {
		showInfoToast(
			t('collection.messages.deleting.title'),
			t('collection.messages.deleting.description')
		);
		try {
			await handleSneakerDelete(id);
			refreshUserData();
			showSuccessToast(
				t('collection.messages.deleted.title'),
				t('collection.messages.deleted.description')
			);
		} catch {
			showErrorToast(
				t('collection.messages.deletionFailed.title'),
				t('collection.messages.deletionFailed.description')
			);
		}
	};

	return (id: string) =>
		Alert.alert(
			t('alert.titles.deleteSneaker'),
			t('alert.descriptions.deleteSneaker'),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{
					text: t('alert.choices.delete'),
					style: 'destructive',
					onPress: () => deleteSneaker(id),
				},
			]
		);
}
