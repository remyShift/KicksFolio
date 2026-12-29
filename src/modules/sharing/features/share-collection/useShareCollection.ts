import { useTranslation } from 'react-i18next';
import { Alert, Share } from 'react-native';

import { useMutation } from '@tanstack/react-query';

import { failureMessage } from '@/platform/unreachable';
import { toast } from '@/ui/toast';

import type { ShareFilters } from '../../domain/shared-collection';
import { useSharingDependencies } from '../../shared/SharingProvider';

/** The filters in use on my collection, at most one choice per criterion. */
type Choices = {
	brand?: ShareFilters['brands'][number];
	size?: ShareFilters['sizes'][number];
	condition?: ShareFilters['conditions'][number];
	status?: ShareFilters['statuses'][number];
};

type Selection = {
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

/** Makes a link to my collection, then opens the share sheet of the phone. */
export function useShareCollection() {
	const { t } = useTranslation();
	const { accountId, sharedCollections } = useSharingDependencies();

	const { mutate } = useMutation({
		mutationFn: async ({
			choices,
			hasChoices,
			count,
			username,
		}: Selection & { hasChoices: boolean }) => {
			if (!accountId) throw new Error('No account to share');
			const url = await sharedCollections.share(
				accountId,
				toFilters(choices)
			);
			const scope = t(
				hasChoices
					? 'share.message.filtered'
					: 'share.message.complete',
				{ total: count }
			);

			await Share.share({
				title: t('share.message.title', { username }),
				message: `${t('share.message.invitation', { username })}\n\n${scope}\n\n${url}`,
			});
		},
		onError: (error) =>
			toast.error(
				t('share.error.title'),
				t(failureMessage(error, 'share.error.description'))
			),
	});

	return (selection: Selection) => {
		const hasChoices = Object.values(selection.choices).some(
			(choice) => choice !== undefined
		);
		const share = () => mutate({ ...selection, hasChoices });

		if (!hasChoices) return share();

		Alert.alert(
			t('share.confirm.title'),
			t('share.confirm.description', { total: selection.count }),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{ text: t('share.confirm.share'), onPress: share },
			]
		);
	};
}
