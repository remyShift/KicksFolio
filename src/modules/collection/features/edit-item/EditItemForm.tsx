import { useTranslation } from 'react-i18next';

import DeleteButton from '@/components/ui/buttons/DeleteButton';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';

import { isAnotherModel } from '../../domain/changed-item';
import type { Item } from '../../domain/item';
import { ItemForm } from '../../shared/item-form/ItemForm';
import { currentValues } from './current-values';
import { useEditItem } from './useEditItem';

type EditItemFormProps = {
	item: Item;
	onEdited: (item: Item) => void;
	onRemove: () => void;
	onBack: () => void;
};

/** The photos are one step away. */
export function EditItemForm({
	item,
	onEdited,
	onRemove,
	onBack,
}: EditItemFormProps) {
	const { t } = useTranslation();
	const { currentUnit } = useSizeUnitStore();
	const editItem = useEditItem(item);

	return (
		<ItemForm
			subject={{ item }}
			initialValues={currentValues(item, currentUnit)}
			firstStep="details"
			referencePicture={item.details.reference.imageUrl}
			canDescribe={(model) => isAnotherModel(item, model)}
			onSubmit={async (draft) => onEdited(await editItem(draft))}
			onBack={onBack}
			texts={{
				photosTitle: t('collection.modal.titles.editImages'),
				photosDescription: t(
					'collection.modal.descriptions.editImages'
				),
				showDetails: t('ui.buttons.save'),
				submit: t('ui.buttons.save'),
			}}
			submitTestID="edit"
			action={<DeleteButton onPressAction={onRemove} testID="delete" />}
		/>
	);
}
