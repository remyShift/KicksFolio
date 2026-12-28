import { useTranslation } from 'react-i18next';

import { type FoundReference, useReferenceSearch } from '@/modules/catalog';
import { toast } from '@/ui/toast';

import { genderOf, type ItemDraft } from '../../domain/new-item';
import { FieldError } from '../../shared/item-form/ItemForm';

const errorOf = (key: string) =>
	new FieldError('sku', `collection.modal.form.errors.sku.${key}`);

/** Gives the draft with the model that its SKU names. Throws what is wrong with this SKU. */
export function useIdentify() {
	const { t } = useTranslation();
	const { bySku } = useReferenceSearch();

	return async (draft: ItemDraft): Promise<ItemDraft> => {
		if (!draft.typedSku) return draft;

		toast.info(
			t('collection.messages.searching.title'),
			t('collection.messages.searching.description')
		);
		let found: FoundReference | null;
		try {
			found = await bySku(draft.typedSku);
		} catch {
			throw errorOf('unavailable');
		}
		if (!found) throw errorOf('notFoundOptional');
		// The size was typed for the other one.
		if (found.gender && found.gender !== genderOf(draft.isForWomen)) {
			throw errorOf(found.gender);
		}
		return { ...draft, found };
	};
}
