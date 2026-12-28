import type { ReactNode } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { PhotoCarousel } from '@/ui/photos/PhotoCarousel';

import { plainDescription } from '../../domain/new-item';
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
			<PhotoCarousel
				photos={
					reference.imageUrl
						? [{ uri: reference.imageUrl, alt: reference.model }]
						: []
				}
				height={200}
			/>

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
				// Smaller on a small phone, where the arrows would cover it.
				style={{ maxHeight: 250 }}
				className="flex-1 bg-white/60 rounded-md p-2 mt-2"
			>
				<Text className="font-open-sans-bold text-gray-900">
					{t('collection.fields.description')}
				</Text>
				{/* The next wish starts from the top of its description. */}
				<ScrollView
					key={reference.id}
					style={{ flex: 1, backgroundColor: 'white', marginTop: 8 }}
					showsVerticalScrollIndicator={true}
					indicatorStyle="black"
				>
					<Text className="font-open-sans text-sm text-gray-900">
						{plainDescription(reference.description) ??
							t('collection.details.noDescription')}
					</Text>
				</ScrollView>
			</View>
		</View>
	);
}
