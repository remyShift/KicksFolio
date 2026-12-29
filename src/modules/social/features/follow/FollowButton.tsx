import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import { useMutation } from '@tanstack/react-query';

import { failureMessage } from '@/platform/unreachable';
import { Icon } from '@/ui/Icon';
import { toast } from '@/ui/toast';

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
	const { accountId, collectors } = useSocialDependencies();
	const refreshFollows = useRefreshFollows();

	const { mutate, isPending } = useMutation({
		mutationFn: async (follow: boolean) => {
			if (!accountId) throw new Error('No account to follow with');
			await (follow
				? collectors.follow(accountId, id)
				: collectors.unfollow(accountId, id));
		},
		onSuccess: (_, follow) => {
			const message = `social.${follow ? 'followed' : 'unfollowed'}`;
			toast.success(t(message), t(`${message}Desc`, { username }));
			// Returned so that the button waits until the counts are fresh.
			return refreshFollows();
		},
		onError: (error) =>
			toast.error(
				t('social.error.followFailed'),
				t(failureMessage(error, 'social.error.followFailedDesc'))
			),
	});

	return (
		<Pressable
			className={`border border-primary ${isFollowed ? 'bg-surface' : 'bg-primary'} p-2 rounded-md flex-row items-center justify-center gap-4 ${isPending ? 'opacity-50' : ''}`}
			onPress={() => mutate(!isFollowed)}
			disabled={isPending}
			accessibilityRole="button"
			testID="follow-button"
		>
			<Text
				className={`font-open-sans-bold ${isFollowed ? 'text-primary' : 'text-on-primary'}`}
			>
				{t(`ui.buttons.${isFollowed ? 'unfollow' : 'follow'}`)}
			</Text>
			<Icon
				name={isFollowed ? 'unfollow' : 'follow'}
				size={20}
				tone={isFollowed ? 'primary' : 'on-primary'}
			/>
		</Pressable>
	);
}
