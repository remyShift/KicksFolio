import { useTranslation } from 'react-i18next';

import { useMutation } from '@tanstack/react-query';

import { failureMessage } from '@/platform/unreachable';
import { toast } from '@/ui/toast';

import {
	type FoundReference,
	SearchUnavailable,
} from '../domain/reference-search';

/** Runs a search and tells how it goes. `data` is null when nothing matches. */
export function useSearch(
	search: (code: string) => Promise<FoundReference | null>,
	onFound: (reference: FoundReference) => void,
	/** Goes on without the search, and says so. */
	onUnavailable: (code: string) => void
) {
	const { t } = useTranslation();

	return useMutation({
		mutationFn: search,
		onMutate: () =>
			toast.info(
				t('collection.messages.searching.title'),
				t('collection.messages.searching.description')
			),
		onSuccess: (reference) => {
			if (!reference) return toast.hide();
			toast.success(
				t('collection.messages.found.title'),
				t('collection.messages.found.description')
			);
			onFound(reference);
		},
		onError: (error, code) => {
			if (error instanceof SearchUnavailable) {
				onUnavailable(code);
				return;
			}
			toast.error(
				t('collection.messages.error.title'),
				t(
					failureMessage(
						error,
						'collection.messages.error.description'
					)
				)
			);
		},
	});
}
