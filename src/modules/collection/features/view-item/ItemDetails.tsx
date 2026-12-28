import type { ReactNode } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { PhotoCarousel } from '@/components/ui/images/photoCaroussel/PhotoCarousel';
import { formatSize } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';
import { useFormatPrice } from '@/platform/preferences/price';

import { type Item, pictureUrls } from '../../domain/item';
import { ConditionBar } from './ConditionBar';

type ItemDetailsProps = {
	item: Item;
	/** What can be done with the reference, next to its name. */
	action?: ReactNode;
};

export function ItemDetails({ item, action }: ItemDetailsProps) {
	const { t } = useTranslation();
	const currentUnit = usePreferences(({ sizeUnit }) => sizeUnit);
	const formatPrice = useFormatPrice();
	const { reference, size, hasOriginalBox, isDeadstock } = item.details;

	const photos = pictureUrls(item).map((uri, index) => ({
		id: `${item.id}-${index}`,
		uri,
		alt: `${reference.model} image ${index + 1}`,
	}));

	return (
		<View className="flex-1 gap-4">
			{photos.length > 0 ? (
				<PhotoCarousel photos={photos} height={200} />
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

						<FontAwesome6
							name="box-archive"
							size={15}
							color={hasOriginalBox ? '#F27329' : 'gray'}
						/>
					</View>
				</View>

				{action}
			</View>

			<View className="flex gap-2">
				<View className="flex-row items-center w-full border-t-2 border-gray-200">
					<Fact
						name={t('collection.fields.size')}
						value={formatSize(size[currentUnit], currentUnit)}
					/>
					<Fact
						name={t('collection.fields.status')}
						value={item.status.toUpperCase()}
					/>
					<Fact
						name={t('collection.fields.value')}
						value={
							item.estimatedValue
								? formatPrice(item.estimatedValue)
								: 'N/A'
						}
						isLast
					/>
				</View>

				<ConditionBar
					condition={item.condition}
					isDeadstock={isDeadstock}
				/>

				<View
					style={{ height: 150 }}
					className="bg-white/60 rounded-md p-2 mt-2"
				>
					<Text className="font-open-sans-bold text-gray-900">
						{t('collection.fields.description')}
					</Text>
					<ScrollView
						style={{ flex: 1, backgroundColor: 'white' }}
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
		</View>
	);
}

type FactProps = { name: string; value: string; isLast?: boolean };

function Fact({ name, value, isLast = false }: FactProps) {
	return (
		<View
			className={`flex-col items-center p-2 gap-1 w-1/3 ${isLast ? '' : 'border-r-2 border-gray-200'}`}
		>
			<Text className="font-open-sans text-center text-sm text-gray-900">
				{name}
			</Text>
			<Text className="font-open-sans-bold text-lg text-center text-gray-900 w-4/5">
				{value}
			</Text>
		</View>
	);
}
