import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { losesValue } from '../../domain/changed-item';
import type { Item } from '../../domain/item';
import type { ItemDraft } from '../../domain/new-item';

/** Asks before another model takes the SKU and the value of the item. False to stay in the form. */
export function useConfirmAnotherModel(item: Item) {
	const { t } = useTranslation();

	return async (draft: ItemDraft): Promise<boolean> => {
		if (!losesValue(item, draft)) return true;

		return new Promise((resolve) =>
			Alert.alert(
				t('alert.titles.anotherModel'),
				t('alert.descriptions.anotherModel', {
					previous: item.details.reference.model,
					next: draft.model,
				}),
				[
					{
						text: t('alert.choices.cancel'),
						style: 'cancel',
						onPress: () => resolve(false),
					},
					{
						text: t('alert.choices.changeModel'),
						style: 'destructive',
						onPress: () => resolve(true),
					},
				],
				{ cancelable: true, onDismiss: () => resolve(false) }
			)
		);
	};
}
