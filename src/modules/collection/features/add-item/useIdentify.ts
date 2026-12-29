import { useRef } from 'react';

import { useTranslation } from 'react-i18next';

import { useMutation } from '@tanstack/react-query';

import type { Gender } from '@/kernel/shoe-size';
import {
	type FoundReference,
	SearchUnavailable,
	useReferenceSearch,
} from '@/modules/catalog';
import { failureMessage } from '@/platform/unreachable';
import { toast } from '@/ui/toast';

import { genderOf, type ItemDraft } from '../../domain/new-item';
import { FieldError } from '../../shared/item-form/ItemForm';

/**
 * Gives the draft with the model that its SKU names. Throws what is wrong with this SKU.
 *
 * When there is no search for now, nothing proves that the SKU is the right one, so it is left
 * out. The owner is told so once, and can describe the pair before adding it.
 */
export function useIdentify(
	/** The owner knows already that this one is left out. */
	unansweredSku: string | undefined,
	onUnanswered: (sku: string) => void
) {
	const { t } = useTranslation();
	const { bySku } = useReferenceSearch();
	// Kept for the next submit: only the first answer for a new SKU has its price.
	const last = useRef<{ sku: string; found: FoundReference } | null>(null);
	// A mutation, so that a failure is logged with the others.
	const search = useMutation({
		mutationFn: (sku: string) => bySku(sku),
		onMutate: () =>
			toast.info(
				t('collection.messages.searching.title'),
				t('collection.messages.searching.description')
			),
	});

	/** Said in a toast too: the form may be closed by now. */
	function errorOf(
		reason: 'unavailable' | 'leftOut' | 'notFoundOptional' | Gender,
		cause?: unknown
	) {
		const message = failureMessage(
			cause,
			`collection.modal.form.errors.sku.${reason}`
		);
		if (reason === 'leftOut') {
			toast.info(t('collection.messages.noSearch.title'), t(message));
		} else {
			toast.error(t('collection.messages.error.title'), t(message));
		}
		return new FieldError('sku', message);
	}

	/** Null when there is no search for now. */
	async function find(sku: string): Promise<FoundReference | null> {
		if (last.current?.sku === sku) return last.current.found;

		let found: FoundReference | null;
		try {
			found = await search.mutateAsync(sku);
		} catch (error) {
			if (!(error instanceof SearchUnavailable)) {
				throw errorOf('unavailable', error);
			}
			if (sku === unansweredSku) return null;
			onUnanswered(sku);
			throw errorOf('leftOut');
		}
		if (!found) throw errorOf('notFoundOptional');
		last.current = { sku, found };
		return found;
	}

	return async (draft: ItemDraft): Promise<ItemDraft> => {
		if (!draft.typedSku) return draft;

		const found = await find(draft.typedSku);
		if (!found) return draft;
		// The catalogue keeps a unisex model as a model for men.
		const gender = found.gender ?? 'men';
		// The size was typed for the other one.
		if (gender !== genderOf(draft.isForWomen)) throw errorOf(gender);
		return { ...draft, found };
	};
}
