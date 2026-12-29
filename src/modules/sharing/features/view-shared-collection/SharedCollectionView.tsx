import { type ReactNode, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Text, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';

import { failureMessage } from '@/platform/unreachable';
import { MainButton } from '@/ui/buttons/MainButton';
import { useColors } from '@/ui/theme/use-colors';

import type { SharedCollection } from '../../domain/shared-collection';
import { sharedCollectionKey } from '../../shared/shared-collection-queries';
import { useSharingDependencies } from '../../shared/SharingProvider';

type SharedCollectionViewProps = {
	token: string;
	/** Leaves a link that cannot be opened. */
	onLeave: () => void;
	renderCollection: (
		collection: SharedCollection,
		refresh: { refreshing: boolean; onRefresh: () => Promise<void> }
	) => ReactNode;
};

/** Opens a link, then lets the screen show what it holds. */
export function SharedCollectionView({
	token,
	onLeave,
	renderCollection,
}: SharedCollectionViewProps) {
	const { t } = useTranslation();
	const colors = useColors();
	const { sharedCollections } = useSharingDependencies();
	const [refreshing, setRefreshing] = useState(false);
	const { data, error, isPending, refetch } = useQuery({
		queryKey: sharedCollectionKey(token),
		queryFn: () => sharedCollections.open(token),
		// Someone else's collection does not stay on the phone.
		gcTime: 0,
	});

	const onRefresh = async () => {
		setRefreshing(true);
		await refetch();
		setRefreshing(false);
	};

	if (isPending) {
		return (
			<View
				testID="opening"
				className="flex-1 bg-background pt-32 px-6 items-center justify-center"
			>
				<ActivityIndicator size="large" color={colors.ink} />
				<Text className="font-open-sans text-ink-muted text-center mt-4">
					{t('share.shared.loading')}
				</Text>
			</View>
		);
	}

	if (!data) {
		return (
			<View
				testID="not-opened"
				className="flex-1 gap-4 bg-background pt-32 px-6 items-center justify-center"
			>
				<Text className="font-open-sans text-ink-muted text-center">
					{t(
						data === null
							? 'share.shared.error.notFound'
							: failureMessage(
									error,
									'share.shared.error.loadFailed'
								)
					)}
				</Text>
				{data === undefined && (
					<MainButton
						content={t('ui.buttons.retry')}
						onPress={() => void refetch()}
					/>
				)}
				<MainButton content={t('ui.buttons.back')} onPress={onLeave} />
			</View>
		);
	}

	return renderCollection(data, { refreshing, onRefresh });
}
