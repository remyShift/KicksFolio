import { useTranslation } from 'react-i18next';
import { Text, TouchableOpacity, View } from 'react-native';

import Entypo from '@expo/vector-icons/Entypo';
import Feather from '@expo/vector-icons/Feather';

import OptimizedSneakerImage from '@/components/ui/images/OptimizedSneakerImage';
import SwipeableRow from '@/components/ui/swipe/SwipeableRow';
import { formatSize } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';
import { useFormatPrice } from '@/platform/preferences/price';

import { type Item, pictureUrls } from '../../domain/item';

type ItemRowProps = {
	item: Item;
	onOpen: () => void;
	/** Without it, the row has no delete button. */
	onRemove?: () => void;
};

export function ItemRow({ item, onOpen, onRemove }: ItemRowProps) {
	const { t } = useTranslation();
	const currentUnit = usePreferences(({ sizeUnit }) => sizeUnit);
	const formatPrice = useFormatPrice();
	const { reference, size } = item.details;

	const facts = [
		reference.brand?.name ?? t('ui.labels.unknownBrand'),
		formatSize(size[currentUnit], currentUnit),
		item.estimatedValue && formatPrice(item.estimatedValue),
	].filter(Boolean);

	return (
		<SwipeableRow
			id={item.id}
			actionCount={onRemove ? 2 : 1}
			renderActions={(closeRow) => (
				<View className="flex-row absolute top-0 left-0 right-0 bottom-0 justify-end items-center bg-[#f8f9fa] gap-1">
					{onRemove && (
						<TouchableOpacity
							className="w-20 h-full items-center justify-center bg-red-500"
							onPress={() => {
								closeRow();
								onRemove();
							}}
							activeOpacity={0.7}
						>
							<Feather name="trash-2" size={24} color="white" />
							<Text className="text-white text-xs font-medium">
								{t('collection.actions.delete')}
							</Text>
						</TouchableOpacity>
					)}

					<TouchableOpacity
						className="w-20 h-full items-center justify-center bg-blue-500"
						onPress={() => {
							closeRow();
							onOpen();
						}}
						activeOpacity={0.7}
					>
						<Entypo name="eye" size={24} color="white" />
						<Text className="text-white text-xs font-medium">
							{t('collection.actions.view')}
						</Text>
					</TouchableOpacity>
				</View>
			)}
		>
			<View className="bg-white py-2 px-4 border border-gray-100">
				<View
					className="flex-row justify-between items-center gap-3"
					pointerEvents="none"
				>
					<OptimizedSneakerImage
						imageUri={pictureUrls(item)[0]}
						width={80}
						height={80}
						borderRadius={8}
						contentFit="contain"
						priority="low"
					/>

					<View className="flex-1">
						<Text
							className="text-lg font-semibold text-gray-900"
							numberOfLines={1}
							ellipsizeMode="tail"
						>
							{reference.model}
						</Text>
						<Text className="text-sm text-gray-600 mt-1">
							{facts.join(' - ')}
						</Text>
						<Text className="text-sm text-gray-500">
							{t('collection.fields.condition')} :{' '}
							{item.condition ? `${item.condition}/10` : 'N/A'}
						</Text>
					</View>
				</View>
			</View>
		</SwipeableRow>
	);
}
