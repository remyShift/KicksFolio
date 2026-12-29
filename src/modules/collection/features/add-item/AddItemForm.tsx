import { useState } from 'react';

import { useTranslation } from 'react-i18next';

import type { FoundReference } from '@/modules/catalog';

import type { Item } from '../../domain/item';
import { ItemForm } from '../../shared/item-form/ItemForm';
import { initialValues } from './initial-values';
import { useAddItem } from './useAddItem';
import { useIdentify } from './useIdentify';

type AddItemFormProps = {
	/** Null when the owner fills everything. */
	found: FoundReference | null;
	/** What the owner searched already, without an answer. */
	sku?: string;
	onAdded: (item: Item) => void;
	onUnsavedInput?: (hasUnsavedInput: boolean) => void;
	onBack: () => void;
};

/** The photos first, then the rest. */
export function AddItemForm({
	found,
	sku,
	onAdded,
	onUnsavedInput,
	onBack,
}: AddItemFormProps) {
	const { t } = useTranslation();
	const addItem = useAddItem();
	const [unansweredSku, setUnansweredSku] = useState(sku);
	const identify = useIdentify(unansweredSku, setUnansweredSku);

	return (
		<ItemForm
			subject={{ found }}
			initialValues={initialValues(found, sku)}
			firstStep="photos"
			asksSku={!found}
			unansweredSku={unansweredSku}
			onSubmit={async (draft) =>
				onAdded(await addItem(await identify(draft)))
			}
			onUnsavedInput={onUnsavedInput}
			onBack={onBack}
			texts={{
				photosTitle: t('collection.modal.titles.addImages'),
				photosDescription: t('collection.modal.descriptions.addImages'),
				showDetails: t('collection.actions.next'),
				submit: t('collection.actions.add'),
			}}
			submitTestID="add"
		/>
	);
}
