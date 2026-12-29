import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, Text, TextInput, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { Icon, type IconName } from '@/ui/Icon';
import { useColors } from '@/ui/theme/use-colors';
import { Title } from '@/ui/Title';

import { toSearch } from '../../domain/collector-search';
import { CollectorRow } from './CollectorRow';
import { useCollectorSearch } from './useCollectorSearch';

/** Finds other collectors by their name. */
export function CollectorSearch({
	onOpen,
}: {
	onOpen: (collectorId: string) => void;
}) {
	const { t } = useTranslation();
	const colors = useColors();
	const [isFocused, setIsFocused] = useState(false);
	const [refreshing, setRefreshing] = useState(false);
	const {
		typed,
		type,
		searchNow,
		collectors,
		isSearching,
		hasFailed,
		loadMore,
		refresh,
	} = useCollectorSearch();

	const onRefresh = async () => {
		if (!collectors && !hasFailed) return;
		setRefreshing(true);
		await refresh();
		setRefreshing(false);
	};

	const renderEmpty = () => {
		if (!toSearch(typed)) {
			return (
				<Message
					icon="find-collectors"
					text={t('search.placeholder')}
					hint={t('search.emptyState')}
				/>
			);
		}
		if (isSearching) return <></>;
		return hasFailed ? (
			<Message icon="load-failed" text={t('search.error.message')} />
		) : (
			<Message icon="collectors" text={t('search.noResults')} />
		);
	};

	return (
		<View className="flex-1 gap-10">
			<View className="flex gap-4">
				<Title content={t('navigation.navbar.search')} />
				<View className="px-4">
					<TextInput
						className={`bg-surface text-ink border border-line rounded-lg p-3 font-open-sans text-base placeholder:text-fill-strong ${
							isFocused ? 'border-primary' : ''
						}`}
						placeholder={t('search.inputPlaceholder')}
						onFocus={() => setIsFocused(true)}
						onBlur={() => setIsFocused(false)}
						value={typed}
						returnKeyType="search"
						onSubmitEditing={searchNow}
						onChangeText={type}
						autoCapitalize="none"
						autoCorrect={false}
						testID="search-input"
					/>
				</View>
			</View>

			<FlatList
				data={collectors ?? []}
				renderItem={({ item }) => (
					<CollectorRow
						collector={item}
						onPress={() => onOpen(item.id)}
					/>
				)}
				keyExtractor={({ id }) => id}
				ListEmptyComponent={renderEmpty()}
				ListFooterComponent={
					isSearching && !refreshing ? (
						<Text className="py-4 text-center font-open-sans text-ink-soft">
							{t('ui.loading')}
						</Text>
					) : (
						<></>
					)
				}
				onEndReached={loadMore}
				onEndReachedThreshold={0.5}
				refreshControl={
					<RefreshControl
						refreshing={refreshing}
						onRefresh={onRefresh}
						tintColor={colors.primary}
						colors={[colors.primary]}
						progressBackgroundColor={colors.surface}
					/>
				}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				testID="search-results-list"
			/>
		</View>
	);
}

type MessageProps = {
	icon: IconName;
	text: string;
	hint?: string;
};

function Message({ icon, text, hint }: MessageProps) {
	return (
		<View className="flex-1 items-center justify-center mt-20">
			<Icon name={icon} size={64} tone="fill-strong" />
			<Text className="font-open-sans text-lg text-ink-muted mt-4 text-center px-8">
				{text}
			</Text>
			{hint && (
				<AppText tone="ink-faint" className="mt-2 text-center px-8">
					{hint}
				</AppText>
			)}
		</View>
	);
}
