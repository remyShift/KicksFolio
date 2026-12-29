import { type ReactElement, type ReactNode, useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, View } from 'react-native';

import { formatSize, type SizeUnit } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';
import { AppText } from '@/ui/AppText';
import { BrandRail } from '@/ui/BrandRail';
import { MainButton } from '@/ui/buttons/MainButton';
import { PictureCard } from '@/ui/PictureCard';
import { useColors } from '@/ui/theme/use-colors';
import { Title } from '@/ui/Title';

import { type BrandGroup, groupByBrand } from '../../domain/group-by-brand';
import { type Item, pictureUrls } from '../../domain/item';
import {
	filterItems,
	filterOptions,
	type ItemFilters,
	type ItemSort,
	sortItems,
} from '../../domain/item-list';
import { useDisplayMode } from '../../shared/display-mode';
import { ItemRow } from './ItemRow';
import { ListControls } from './ListControls';

const BY_NAME: ItemSort = { key: 'name', descending: false };

type Row = BrandGroup<Item> | Item;

type ItemsViewProps = {
	/** Undefined until they are loaded. */
	items: Item[] | undefined;
	hasFailed?: boolean;
	/** Receives the filters in use and how many items they keep. */
	renderHeader: (shown: { filters: ItemFilters; count: number }) => ReactNode;
	refreshing: boolean;
	onRefresh: () => void;
	/** `shown` is every item on screen, in the order of the screen. */
	onOpen: (item: Item, shown: Item[]) => void;
	onAdd?: () => void;
	onRemove?: (item: Item) => void;
};

/** Items as cards grouped by brand, or as a list to sort and filter. */
export function ItemsView({
	items,
	hasFailed = false,
	renderHeader,
	refreshing,
	onRefresh,
	onOpen,
	onAdd,
	onRemove,
}: ItemsViewProps) {
	const colors = useColors();
	const currentUnit = usePreferences(({ sizeUnit }) => sizeUnit);
	const [sort, setSort] = useState(BY_NAME);
	const [chosen, setChosen] = useState<{
		filters: ItemFilters;
		unit: SizeUnit;
	}>({ filters: {}, unit: currentUnit });

	// A size means nothing in another unit.
	const filters = useMemo(
		() =>
			chosen.unit === currentUnit
				? chosen.filters
				: { ...chosen.filters, size: undefined },
		[chosen, currentUnit]
	);

	const isList = useDisplayMode(({ mode }) => mode) === 'list';

	const list = useMemo(
		() =>
			sortItems(
				filterItems(items ?? [], filters, currentUnit),
				sort,
				currentUnit
			),
		[items, filters, sort, currentUnit]
	);
	const groups = useMemo(
		() =>
			groupByBrand(
				sortItems(items ?? [], BY_NAME, currentUnit),
				(item) => item.details.reference
			),
		[items, currentUnit]
	);

	const rows: Row[] = isList ? list : groups;
	// The controls are on the list only, so the cards show everything.
	const shown = isList ? list : groups.flatMap((group) => group.entries);

	const renderRow = (row: Row): ReactElement =>
		'entries' in row ? (
			<BrandRail
				brand={row.brand}
				entries={row.entries}
				keyOf={(item) => item.id}
				renderCard={(item) => (
					<PictureCard
						title={item.details.reference.model}
						pictureUrl={pictureUrls(item)[0]}
						isPictureWhole={!!item.details.reference.imageUrl}
						label={formatSize(
							item.details.size[currentUnit],
							currentUnit
						)}
						onPress={() => onOpen(item, shown)}
					/>
				)}
			/>
		) : (
			<ItemRow
				item={row}
				onOpen={() => onOpen(row, shown)}
				onRemove={onRemove && (() => onRemove(row))}
			/>
		);

	return (
		<FlatList
			className="flex-1 mt-16"
			testID="items-view"
			data={rows}
			keyExtractor={(row) =>
				'entries' in row ? `brand-${row.brand}` : row.id
			}
			renderItem={({ item: row }) => renderRow(row)}
			ListHeaderComponent={
				<>
					{renderHeader({
						filters: isList ? filters : {},
						count: shown.length,
					})}
					{isList && items && items.length > 0 && (
						<ListControls
							count={list.length}
							sort={sort}
							onSort={setSort}
							filters={filters}
							onFilter={(filters) =>
								setChosen({ filters, unit: currentUnit })
							}
							options={filterOptions(items, currentUnit)}
						/>
					)}
				</>
			}
			ListFooterComponent={
				<>
					{items?.length === 0 && <NoItem onAdd={onAdd} />}
					{!items && hasFailed && <LoadFailed />}
				</>
			}
			contentContainerStyle={{ paddingBottom: 20 }}
			showsVerticalScrollIndicator={false}
			keyboardShouldPersistTaps="handled"
			refreshControl={
				<RefreshControl
					refreshing={refreshing}
					onRefresh={onRefresh}
					tintColor={colors.primary}
					colors={[colors.primary]}
					progressBackgroundColor={colors.surface}
					progressViewOffset={60}
				/>
			}
		/>
	);
}

function NoItem({ onAdd }: { onAdd?: () => void }) {
	const { t } = useTranslation();

	return (
		<View className="gap-8 items-center justify-center h-64">
			<Title content={t('collection.pages.empty.title')} isCentered />
			{onAdd && (
				<MainButton
					content={t('collection.actions.add')}
					onPress={onAdd}
				/>
			)}
		</View>
	);
}

function LoadFailed() {
	const { t } = useTranslation();

	return (
		<View className="gap-8 items-center justify-center h-64">
			<Title
				content={t('collection.pages.loadFailed.title')}
				isCentered
			/>
			<AppText variant="body" className="text-center px-8">
				{t('collection.pages.loadFailed.description')}
			</AppText>
		</View>
	);
}
