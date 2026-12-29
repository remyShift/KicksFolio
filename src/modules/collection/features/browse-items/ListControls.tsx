import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import {
	Pressable,
	ScrollView,
	Text,
	TouchableOpacity,
	View,
} from 'react-native';

import { countForm } from '@/locales/count-form';
import { Icon } from '@/ui/Icon';

import {
	type FilterOptions,
	type ItemFilters,
	type ItemSort,
	type SortKey,
	toggleSort,
} from '../../domain/item-list';

const SORT_KEYS: SortKey[] = ['name', 'brand', 'size', 'condition', 'value'];

type ListControlsProps = {
	count: number;
	sort: ItemSort;
	onSort: (sort: ItemSort) => void;
	filters: ItemFilters;
	onFilter: (filters: ItemFilters) => void;
	options: FilterOptions;
};

export function ListControls({
	count,
	sort,
	onSort,
	filters,
	onFilter,
	options,
}: ListControlsProps) {
	const { t, i18n } = useTranslation();
	const [showFilters, setShowFilters] = useState(false);
	const inUse = Object.values(filters).filter(
		(choice) => choice !== undefined
	).length;

	return (
		<View className="py-2 bg-background border-b border-line mb-2">
			<View className="flex-row justify-between items-center mb-3 px-4">
				<Text className="text-lg font-semibold text-ink">
					{count}{' '}
					{t(
						`collection.stats.sneakers.${countForm(count, i18n.language)}`
					).toLowerCase()}
				</Text>
				<TouchableOpacity
					className="flex-row items-center"
					onPress={() => setShowFilters(!showFilters)}
				>
					<Icon
						name="filter"
						size={16}
						tone={inUse ? 'primary' : 'ink-muted'}
					/>
					<Text
						className={`ml-1 ${inUse ? 'text-primary font-semibold' : 'text-ink-soft'}`}
					>
						{t('collection.filters.title')}
						{inUse > 0 && ` (${inUse})`}
					</Text>
				</TouchableOpacity>
			</View>

			<View className="flex-row flex-wrap gap-2 mb-2 px-4">
				<Text className="text-sm font-medium text-ink mr-2">
					{t('collection.filters.sortBy')}
				</Text>
				{SORT_KEYS.map((key) => {
					const isActive = key === sort.key;
					return (
						<TouchableOpacity
							key={key}
							className={`px-2 py-1 rounded flex-row items-center gap-1 ${isActive ? 'bg-primary' : 'bg-fill'}`}
							onPress={() => onSort(toggleSort(sort, key))}
						>
							<Text
								className={`text-xs ${isActive ? 'text-on-primary' : 'text-ink'}`}
							>
								{t(`collection.fields.${key}`)}
							</Text>
							{isActive && (
								<Icon
									name={
										sort.descending
											? 'sort-down'
											: 'sort-up'
									}
									size={12}
									tone="on-primary"
								/>
							)}
						</TouchableOpacity>
					);
				})}
			</View>

			{showFilters && (
				<View className="px-4 py-2 bg-surface-muted border border-line rounded mx-4 mb-2">
					<View className="flex-row justify-between items-center mb-3">
						<Text className="text-base font-semibold text-ink">
							{t('collection.filters.title')}
						</Text>
						<TouchableOpacity onPress={() => onFilter({})}>
							<Text className="text-primary text-sm font-medium">
								{t('collection.filters.clearAll')}
							</Text>
						</TouchableOpacity>
					</View>

					<Choices
						title={t('collection.fields.brand')}
						values={options.brand}
						chosen={filters.brand}
						onChoose={(brand) => onFilter({ ...filters, brand })}
					/>
					<Choices
						title={t('collection.fields.size')}
						values={options.size}
						chosen={filters.size}
						onChoose={(size) => onFilter({ ...filters, size })}
					/>
					<Choices
						title={t('collection.fields.condition')}
						values={options.condition}
						labelOf={(condition) => `${condition}/10`}
						chosen={filters.condition}
						onChoose={(condition) =>
							onFilter({ ...filters, condition })
						}
					/>
					<Choices
						title={t('collection.fields.status')}
						values={options.status}
						labelOf={(status) => status.toUpperCase()}
						chosen={filters.status}
						onChoose={(status) => onFilter({ ...filters, status })}
					/>
				</View>
			)}
		</View>
	);
}

type ChoicesProps<T> = {
	title: string;
	values: T[];
	labelOf?: (value: T) => string;
	chosen: T | undefined;
	onChoose: (value: T | undefined) => void;
};

function Choices<T extends string | number>({
	title,
	values,
	labelOf = String,
	chosen,
	onChoose,
}: ChoicesProps<T>) {
	const { t } = useTranslation();
	// First when the panel opens, in sight on a narrow phone. Then nothing moves.
	const [first] = useState(chosen);
	const others = values.filter((value) => value !== first);
	const ordered = others.length < values.length ? [first, ...others] : values;

	return (
		<View className="mb-3">
			<Text className="text-sm font-medium text-ink-soft mb-2">
				{title} :
			</Text>
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				keyboardShouldPersistTaps="handled"
				testID="filter-choices"
			>
				{[undefined, ...ordered].map((value) => {
					const isActive = value === chosen;
					return (
						<Pressable
							key={value ?? 'all'}
							className={`px-3 py-2 rounded-lg mr-2 mb-2 active:opacity-20 ${isActive ? 'bg-primary' : 'bg-fill'}`}
							onPress={() => onChoose(value)}
							accessibilityRole="button"
							accessibilityState={{ selected: isActive }}
						>
							<Text
								className={`text-sm ${isActive ? 'text-on-primary' : 'text-ink-muted'}`}
							>
								{value === undefined
									? t('collection.filters.all')
									: labelOf(value)}
							</Text>
						</Pressable>
					);
				})}
			</ScrollView>
		</View>
	);
}
