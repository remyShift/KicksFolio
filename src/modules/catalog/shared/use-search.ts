import { useTranslation } from 'react-i18next';

import { useMutation } from '@tanstack/react-query';

import useToast from '@/hooks/ui/useToast';

import type { FoundReference } from '../domain/reference-search';

/** Runs a search and tells how it goes. `data` is null when nothing matches. */
export function useSearch(
	search: (code: string) => Promise<FoundReference | null>,
	onFound: (reference: FoundReference) => void
) {
	const { t } = useTranslation();
	const { showInfoToast, showSuccessToast, showErrorToast } = useToast();

	return useMutation({
		mutationFn: search,
		onMutate: () =>
			showInfoToast(
				t('collection.messages.searching.title'),
				t('collection.messages.searching.description')
			),
		onSuccess: (reference) => {
			if (!reference) return;
			showSuccessToast(
				t('collection.messages.found.title'),
				t('collection.messages.found.description')
			);
			onFound(reference);
		},
		onError: () =>
			showErrorToast(
				t('collection.messages.error.title'),
				t('collection.messages.error.description')
			),
	});
}
