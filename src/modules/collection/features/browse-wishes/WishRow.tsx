import { useTranslation } from 'react-i18next';
import { Alert, Text, TouchableOpacity, View } from 'react-native';

import Entypo from '@expo/vector-icons/Entypo';
import Feather from '@expo/vector-icons/Feather';

import OptimizedSneakerImage from '@/components/ui/images/OptimizedSneakerImage';
import SwipeableRow from '@/components/ui/swipe/SwipeableRow';

import type { Wish } from '../../domain/wish';
import { useSetWished } from '../../shared/use-wishes';

type WishRowProps = {
	wish: Wish;
	onView: () => void;
};

export function WishRow({ wish: { reference }, onView }: WishRowProps) {
	const { t } = useTranslation();
	const { mutate } = useSetWished(reference.id);

	const confirmRemoval = () => {
		Alert.alert(
			t('alert.titles.deleteWishlist'),
			t('alert.descriptions.deleteWishlist'),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{
					text: t('alert.choices.delete'),
					style: 'destructive',
					onPress: () => mutate(false),
				},
			]
		);
	};

	return (
		<SwipeableRow
			id={reference.id}
			actionCount={2}
			renderActions={(closeRow) => (
				<View className="flex-row absolute top-0 left-0 right-0 bottom-0 justify-end items-center bg-[#f8f9fa] gap-1">
					<TouchableOpacity
						className="w-20 h-full items-center justify-center bg-red-600"
						onPress={() => {
							closeRow();
							confirmRemoval();
						}}
						activeOpacity={0.7}
					>
						<Feather name="trash-2" size={24} color="white" />
						<Text className="text-white text-xs font-medium">
							{t('collection.actions.delete')}
						</Text>
					</TouchableOpacity>

					<TouchableOpacity
						className="w-20 h-full items-center justify-center bg-blue-500"
						onPress={() => {
							closeRow();
							onView();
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
						imageUri={reference.imageUrl ?? ''}
						width={80}
						height={80}
						borderRadius={8}
						contentFit="contain"
						priority="low"
					/>

					<View className="flex-1 mr-4">
						<Text className="text-base font-semibold text-gray-900 mb-1">
							{reference.brand?.name ??
								t('ui.labels.unknownBrand')}{' '}
							- {reference.model}
						</Text>

						<Text className="text-xs text-gray-500">
							{reference.gender?.toUpperCase()}
						</Text>

						{reference.sku && (
							<Text className="text-xs text-gray-500">
								SKU: {reference.sku}
							</Text>
						)}
					</View>
				</View>
			</View>
		</SwipeableRow>
	);
}
