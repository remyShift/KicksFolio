import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Text, TouchableOpacity, View } from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';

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
	const { t } = useTranslation();
	const [showFilters, setShowFilters] = useState(false);

	return (
		<View className="py-2 bg-background border-b border-gray-200 mb-2">
			<View className="flex-row justify-between items-center mb-3 px-4">
				<Text className="text-lg font-semibold">
					{count} {count > 1 ? 'sneakers' : 'sneaker'}
				</Text>
				<TouchableOpacity
					className="flex-row items-center"
					onPress={() => setShowFilters(!showFilters)}
				>
					<Ionicons name="filter" size={16} color="gray" />
					<Text className="ml-1 text-gray-600">
						{t('collection.filters.title')}
					</Text>
				</TouchableOpacity>
			</View>

			<View className="flex-row flex-wrap gap-2 mb-2 px-4">
				<Text className="text-sm font-medium text-gray-900 mr-2">
					{t('collection.filters.sortBy')}
				</Text>
				{SORT_KEYS.map((key) => {
					const isActive = key === sort.key;
					return (
						<TouchableOpacity
							key={key}
							className={`px-2 py-1 rounded flex-row items-center gap-1 ${isActive ? 'bg-primary' : 'bg-gray-200'}`}
							onPress={() => onSort(toggleSort(sort, key))}
						>
							<Text
								className={`text-xs ${isActive ? 'text-white' : 'text-gray-900'}`}
							>
								{t(`collection.fields.${key}`)}
							</Text>
							{isActive && (
								<Ionicons
									name={
										sort.descending
											? 'chevron-down'
											: 'chevron-up'
									}
									size={12}
									color="white"
								/>
							)}
						</TouchableOpacity>
					);
				})}
			</View>

			{showFilters && (
				<View className="px-4 py-2 bg-gray-50 border border-gray-200 rounded mx-4 mb-2">
					<View className="flex-row justify-between items-center mb-3">
						<Text className="text-base font-semibold text-gray-900">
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

	return (
		<View className="mb-3">
			<Text className="text-sm font-medium text-gray-700 mb-2">
				{title} :
			</Text>
			<View className="flex-row flex-wrap">
				{[undefined, ...values].map((value) => {
					const isActive = value === chosen;
					return (
						<TouchableOpacity
							key={value ?? 'all'}
							className={`px-3 py-2 rounded-lg mr-2 mb-2 ${isActive ? 'bg-primary' : 'bg-gray-100'}`}
							onPress={() => onChoose(value)}
							accessibilityRole="button"
							accessibilityState={{ selected: isActive }}
						>
							<Text
								className={`text-sm ${isActive ? 'text-white' : 'text-gray-500'}`}
							>
								{value === undefined
									? t('collection.filters.all')
									: labelOf(value)}
							</Text>
						</TouchableOpacity>
					);
				})}
			</View>
		</View>
	);
}
