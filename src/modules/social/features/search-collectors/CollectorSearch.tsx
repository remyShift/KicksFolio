import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, Text, TextInput, View } from 'react-native';

import Feather from '@expo/vector-icons/Feather';

import Title from '@/components/ui/text/Title';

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
					icon="search"
					text={t('search.placeholder')}
					hint={t('search.emptyState')}
				/>
			);
		}
		if (isSearching) return <></>;
		return hasFailed ? (
			<Message icon="alert-circle" text={t('search.error.message')} />
		) : (
			<Message icon="users" text={t('search.noResults')} />
		);
	};

	return (
		<View className="flex-1 gap-10">
			<View className="flex gap-4">
				<Title content={t('navigation.navbar.search')} />
				<View className="px-4">
					<TextInput
						className={`bg-white border border-gray-200 rounded-lg p-3 font-open-sans text-base placeholder:text-gray-300 ${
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
						<Text className="py-4 text-center font-open-sans text-gray-700">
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
						tintColor="#F27329"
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
	icon: 'search' | 'users' | 'alert-circle';
	text: string;
	hint?: string;
};

function Message({ icon, text, hint }: MessageProps) {
	return (
		<View className="flex-1 items-center justify-center mt-20">
			<Feather name={icon} size={64} color="#ccc" />
			<Text className="font-open-sans text-lg text-gray-500 mt-4 text-center px-8">
				{text}
			</Text>
			{hint && (
				<Text className="font-open-sans text-sm text-gray-400 mt-2 text-center px-8">
					{hint}
				</Text>
			)}
		</View>
	);
}
