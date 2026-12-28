import type { ReactNode } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { PhotoCarousel } from '@/components/ui/images/photoCaroussel/PhotoCarousel';

import type { Wish } from '../../domain/wish';

type WishDetailsProps = {
	wish: Wish;
	/** What can be done with the reference, next to its name. */
	action?: ReactNode;
};

export function WishDetails({ wish: { reference }, action }: WishDetailsProps) {
	const { t } = useTranslation();

	return (
		<View className="flex-1 gap-4">
			{reference.imageUrl ? (
				<PhotoCarousel
					photos={[
						{
							id: reference.id,
							uri: reference.imageUrl,
							alt: reference.model,
						},
					]}
					height={200}
				/>
			) : (
				<View className="h-50 bg-gray-200 rounded-md flex items-center justify-center">
					<MaterialIcons name="image" size={48} color="gray" />
					<Text className="text-gray-500 mt-2">
						{t('ui.labels.noPicture')}
					</Text>
				</View>
			)}

			<View className="flex-row justify-between items-center">
				<View className="flex gap-0 w-[87%]">
					<Text className="font-open-sans-bold text-lg text-gray-900">
						{reference.gender === 'women'
							? `${reference.model} - WMNS`
							: reference.model}
					</Text>
					<View className="flex-row items-center gap-2">
						<Text className="font-open-sans-bold-italic text-base text-gray-900">
							{reference.brand?.name.toUpperCase() ??
								t('ui.labels.unknownBrand')}
						</Text>

						{reference.sku && (
							<Text className="font-open-sans-bold text-sm text-gray-900">
								| {reference.sku.toUpperCase()}
							</Text>
						)}
					</View>
				</View>

				{action}
			</View>

			<View
				style={{ minHeight: 250 }}
				className="bg-white/60 rounded-md p-2 mt-2"
			>
				<Text className="font-open-sans-bold text-gray-900">
					{t('collection.fields.description')}
				</Text>
				<ScrollView
					style={{ flex: 1, backgroundColor: 'white', marginTop: 8 }}
					showsVerticalScrollIndicator={true}
					indicatorStyle="black"
				>
					<Text className="font-open-sans text-sm text-gray-900">
						{reference.description ??
							t('collection.details.noDescription')}
					</Text>
				</ScrollView>
			</View>
		</View>
	);
}
