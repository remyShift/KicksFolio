import type { ReactNode } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { PhotoCarousel } from '@/ui/photos/PhotoCarousel';
import { useColors, useIsDark } from '@/ui/theme/use-colors';

import { plainDescription } from '../../domain/new-item';
import type { Wish } from '../../domain/wish';

const DESCRIPTION_HEIGHT = { min: 100, max: 250 };

type WishDetailsProps = {
	wish: Wish;
	/** What can be done with the reference, next to its name. */
	action?: ReactNode;
};

export function WishDetails({ wish: { reference }, action }: WishDetailsProps) {
	const colors = useColors();
	const { fontScale } = useWindowDimensions();
	const isDark = useIsDark();
	const { t } = useTranslation();

	return (
		<ScrollView
			// The next wish starts from the top.
			key={reference.id}
			className="flex-1"
			// Only a small phone, or large text, has something to scroll.
			alwaysBounceVertical={false}
			contentContainerClassName="grow gap-4"
			testID="wish-scroll"
		>
			<PhotoCarousel
				photos={
					reference.imageUrl
						? [
								{
									uri: reference.imageUrl,
									alt: reference.model,
									isWhole: true,
								},
							]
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
					<View
						className="flex-row flex-wrap items-center gap-x-2"
						testID="wish-brand"
					>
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
				// Smaller on a small phone, down to a few lines.
				style={{
					minHeight: DESCRIPTION_HEIGHT.min * fontScale,
					maxHeight: DESCRIPTION_HEIGHT.max * fontScale,
				}}
				testID="description"
				className="flex-1 bg-surface/60 rounded-md p-2 mt-2"
			>
				<Text className="font-open-sans-bold text-ink">
					{t('collection.fields.description')}
				</Text>
				<ScrollView
					nestedScrollEnabled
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
		</ScrollView>
	);
}
