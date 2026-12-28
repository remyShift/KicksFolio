import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import Feather from '@expo/vector-icons/Feather';

import { useMutation } from '@tanstack/react-query';

import useToast from '@/hooks/ui/useToast';

import type { Collector } from '../../domain/collector';
import { useCollector, useRefreshFollows } from '../../shared/follow-queries';
import { useSocialDependencies } from '../../shared/SocialProvider';

/** Follows a collector, or stops. */
export function FollowButton({ collectorId }: { collectorId: string }) {
	const { data: collector } = useCollector(collectorId);

	return collector ? <ToggleFollow collector={collector} /> : null;
}

function ToggleFollow({
	collector: { id, username, isFollowed },
}: {
	collector: Collector;
}) {
	const { t } = useTranslation();
	const { accountId, collectors, onFollowChanged } = useSocialDependencies();
	const refreshFollows = useRefreshFollows();
	const { showSuccessToast, showErrorToast } = useToast();

	const { mutate, isPending } = useMutation({
		mutationFn: async (follow: boolean) => {
			if (!accountId) throw new Error('No account to follow with');
			await (follow
				? collectors.follow(accountId, id)
				: collectors.unfollow(accountId, id));
		},
		onSuccess: (_, follow) => {
			const message = `social.${follow ? 'followed' : 'unfollowed'}`;
			showSuccessToast(t(message), t(`${message}Desc`, { username }));
			onFollowChanged(id, follow);
			// Returned so that the button waits until the counts are fresh.
			return refreshFollows();
		},
		onError: () =>
			showErrorToast(
				t('social.error.followFailed'),
				t('social.error.followFailedDesc')
			),
	});

	return (
		<Pressable
			className={`${isFollowed ? 'bg-gray-300' : 'bg-primary'} p-2 rounded-md flex-row items-center justify-center gap-4 ${isPending ? 'opacity-50' : ''}`}
			onPress={() => mutate(!isFollowed)}
			disabled={isPending}
			accessibilityRole="button"
			testID="follow-button"
		>
			<Text className="font-open-sans-bold text-md text-white">
				{t(`ui.buttons.${isFollowed ? 'unfollow' : 'follow'}`)}
			</Text>
			<Feather
				name={isFollowed ? 'user-x' : 'user-check'}
				size={20}
				color="white"
			/>
		</Pressable>
	);
}
