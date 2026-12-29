import { useEffect, useRef } from 'react';

import { useTranslation } from 'react-i18next';
import { Share } from 'react-native';

import { useMutation } from '@tanstack/react-query';

import { failureMessage } from '@/platform/unreachable';
import { toast } from '@/ui/toast';

import type { LinkLifetime } from '../../domain/link-lifetime';
import type { ShareFilters } from '../../domain/shared-collection';
import { useSharingDependencies } from '../../shared/SharingProvider';

/** The filters in use on my collection, at most one choice per criterion. */
type Choices = {
	brand?: ShareFilters['brands'][number];
	size?: ShareFilters['sizes'][number];
	condition?: ShareFilters['conditions'][number];
	status?: ShareFilters['statuses'][number];
};

export type Selection = {
	choices: Choices;
	/** How many items they keep. */
	count: number;
	username: string;
};

const toList = <T>(choice: T | undefined) =>
	choice === undefined ? [] : [choice];

const toFilters = ({
	brand,
	size,
	condition,
	status,
}: Choices): ShareFilters => ({
	brands: toList(brand),
	sizes: toList(size),
	conditions: toList(condition),
	statuses: toList(status),
});

export const isPartial = ({ choices }: Selection) =>
	Object.values(choices).some((choice) => choice !== undefined);

/**
 * Makes a link to my collection, then opens the share sheet of the phone, unless
 * who asked for it has left by then (`isActive`). `onShared` is called once that sheet is done.
 */
export function useShareCollection(
	selection: Selection,
	{ isActive, onShared }: { isActive: boolean; onShared: () => void }
) {
	const { t } = useTranslation();
	const { accountId, sharedCollections } = useSharingDependencies();
	const hasLeft = useRef(false);

	useEffect(() => {
		hasLeft.current = !isActive;
		return () => {
			hasLeft.current = true;
		};
	}, [isActive]);

	return useMutation({
		mutationFn: async (lifetime: LinkLifetime) => {
			if (!accountId) throw new Error('No account to share');
			const { choices, count, username } = selection;
			const url = await sharedCollections.share(
				accountId,
				toFilters(choices),
				lifetime
			);
			if (hasLeft.current) return;
			const scope = t(
				isPartial(selection)
					? 'share.message.filtered'
					: 'share.message.complete',
				{ total: count }
			);

			await Share.share({
				title: t('share.message.title', { username }),
				message: `${t('share.message.invitation', { username })}\n\n${scope}\n\n${url}`,
			});
			if (!hasLeft.current) onShared();
		},
		onError: (error) =>
			toast.error(
				t('share.error.title'),
				t(failureMessage(error, 'share.error.description'))
			),
	});
}
