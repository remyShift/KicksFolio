import type { ReactNode } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { PhotoCarousel } from '@/ui/photos/PhotoCarousel';
import { useColors, useIsDark } from '@/ui/theme/use-colors';

import { plainDescription } from '../../domain/new-item';
import type { Wish } from '../../domain/wish';

type WishDetailsProps = {
	wish: Wish;
	/** What can be done with the reference, next to its name. */
	action?: ReactNode;
};

export function WishDetails({ wish: { reference }, action }: WishDetailsProps) {
	const colors = useColors();
	const isDark = useIsDark();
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
					<AppText variant="title">
						{reference.gender === 'women'
							? `${reference.model} - WMNS`
							: reference.model}
					</AppText>
					<View className="flex-row items-center gap-2">
						<AppText variant="choice">
							{reference.brand?.name.toUpperCase() ??
								t('ui.labels.unknownBrand')}
						</AppText>

						{reference.sku && (
							<AppText variant="label-small">
								| {reference.sku.toUpperCase()}
							</AppText>
						)}
					</View>
				</View>

				{action}
			</View>

			<View
				// Smaller on a small phone, where the arrows would cover it.
				style={{ maxHeight: 250 }}
				className="flex-1 bg-surface/60 rounded-md p-2 mt-2"
			>
				<Text className="font-open-sans-bold text-ink">
					{t('collection.fields.description')}
				</Text>
				{/* The next wish starts from the top of its description. */}
				<ScrollView
					key={reference.id}
					style={{
						flex: 1,
						backgroundColor: colors.surface,
						marginTop: 8,
					}}
					showsVerticalScrollIndicator={true}
					indicatorStyle={isDark ? 'white' : 'black'}
				>
					<AppText>
						{plainDescription(reference.description) ??
							t('collection.details.noDescription')}
					</AppText>
				</ScrollView>
			</View>
		</View>
	);
}
