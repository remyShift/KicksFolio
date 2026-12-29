import { type ReactNode, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';

import { MainButton } from '@/ui/buttons/MainButton';

import type { Collector, VisitedItem } from '../../domain/collector';
import { useCollector } from '../../shared/follow-queries';
import { useSocialDependencies } from '../../shared/SocialProvider';

type Visit = {
	collector: Collector;
	/** Undefined until they are loaded. */
	items: VisitedItem[] | undefined;
	hasFailed: boolean;
	refreshing: boolean;
	onRefresh: () => Promise<void>;
};

type CollectorViewProps = {
	collectorId: string;
	/** Leaves a profile that cannot be shown. */
	onLeave: () => void;
	renderVisit: (visit: Visit) => ReactNode;
};

/** Reads someone's profile and items, then lets the screen show them. */
export function CollectorView({
	collectorId,
	onLeave,
	renderVisit,
}: CollectorViewProps) {
	const { t } = useTranslation();
	const { collectors } = useSocialDependencies();
	const [refreshing, setRefreshing] = useState(false);
	const profile = useCollector(collectorId);
	const items = useQuery({
		queryKey: ['visited-items', collectorId],
		queryFn: () => collectors.itemsOf(collectorId),
		// They do not stay on the phone.
		gcTime: 0,
	});

	const onRefresh = async () => {
		setRefreshing(true);
		await Promise.all([profile.refetch(), items.refetch()]);
		setRefreshing(false);
	};

	if (profile.data) {
		return renderVisit({
			collector: profile.data,
			items: items.data,
			hasFailed: items.isError,
			refreshing,
			onRefresh,
		});
	}

	return (
		<View className="flex-1 gap-4 bg-background pt-32 items-center justify-center">
			<Text className="font-open-sans text-ink-muted text-center">
				{t(messageOf(profile))}
			</Text>
			{!profile.isPending && (
				<MainButton content={t('ui.buttons.back')} onPress={onLeave} />
			)}
		</View>
	);
}

function messageOf({
	isPending,
	isError,
}: {
	isPending: boolean;
	isError: boolean;
}) {
	if (isPending) return 'ui.loading';
	return isError ? 'social.error.loadFailed' : 'search.error.notFound';
}
