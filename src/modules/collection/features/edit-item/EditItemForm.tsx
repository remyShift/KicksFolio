import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';

import { usePreferences } from '@/platform/preferences/preferences';
import { IconButton } from '@/ui/buttons/IconButton';
import { Icon } from '@/ui/Icon';

import { isAnotherModel } from '../../domain/changed-item';
import type { Item } from '../../domain/item';
import { ItemForm } from '../../shared/item-form/ItemForm';
import { useItems } from '../../shared/use-items';
import { currentValues } from './current-values';
import { useConfirmAnotherModel } from './useConfirmAnotherModel';
import { useEditItem } from './useEditItem';

type EditItemFormProps = {
	itemId: string;
	onEdited: (item: Item) => void;
	onRemove: () => void;
	onUnsavedInput?: (hasUnsavedInput: boolean) => void;
	onBack: () => void;
};

/**
 * Starts from the collection of the owner: the screen before may show the item
 * without all it holds, like a shared link, and the form saves everything.
 */
export function EditItemForm({ itemId, ...props }: EditItemFormProps) {
	const { data: items } = useItems();
	const item = items?.find(({ id }) => id === itemId);

	if (!item) return <ActivityIndicator className="flex-1" />;
	return <LoadedForm item={item} {...props} />;
}

type LoadedFormProps = Omit<EditItemFormProps, 'itemId'> & { item: Item };

/** The photos are one step away. */
function LoadedForm({
	item,
	onEdited,
	onRemove,
	onUnsavedInput,
	onBack,
}: LoadedFormProps) {
	const { t } = useTranslation();
	const { sizeUnit, currency } = usePreferences();
	const editItem = useEditItem(item);
	const confirmAnotherModel = useConfirmAnotherModel(item);

	return (
		<ItemForm
			subject={{ item }}
			initialValues={currentValues(item, sizeUnit, currency)}
			firstStep="details"
			referencePicture={item.details.reference.imageUrl}
			canDescribe={(model) => isAnotherModel(item, model)}
			onSubmit={async (draft) => {
				if (!(await confirmAnotherModel(draft))) return;
				onEdited(await editItem(draft));
			}}
			onUnsavedInput={onUnsavedInput}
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
			action={
				<IconButton
					label={t('ui.buttons.delete')}
					onPress={onRemove}
					testID="delete-button"
				>
					<Icon name="remove" tone="danger" />
				</IconButton>
			}
		/>
	);
}
