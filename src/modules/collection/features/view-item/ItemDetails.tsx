import type { ReactNode } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { formatSize } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';
import { useFormatPrice } from '@/platform/preferences/price';
import { AppText } from '@/ui/AppText';
import { Icon } from '@/ui/Icon';
import { PhotoCarousel } from '@/ui/photos/PhotoCarousel';
import { useColors, useIsDark } from '@/ui/theme/use-colors';

import { type Item, pictureUrls } from '../../domain/item';
import { plainDescription } from '../../domain/new-item';
import { ConditionBar } from './ConditionBar';

const DESCRIPTION_HEIGHT = 150;

type ItemDetailsProps = {
	item: Item;
	/** What can be done with the reference, next to its name. */
	action?: ReactNode;
};

export function ItemDetails({ item, action }: ItemDetailsProps) {
	const colors = useColors();
	const { fontScale } = useWindowDimensions();
	const isDark = useIsDark();
	const { t } = useTranslation();
	const currentUnit = usePreferences(({ sizeUnit }) => sizeUnit);
	const formatPrice = useFormatPrice();
	const { reference, size, hasOriginalBox, isDeadstock } = item.details;

	const photos = pictureUrls(item).map((uri) => ({
		uri,
		alt: reference.model,
		isWhole: uri === reference.imageUrl,
	}));

	return (
		<ScrollView
			// The next item starts from its first photo, and from the top.
			key={item.id}
			className="flex-1"
			// Only a small phone has something to scroll.
			alwaysBounceVertical={false}
			contentContainerClassName="gap-4"
		>
			<PhotoCarousel photos={photos} height={200} />

			<View className="flex-row justify-between items-center">
				<View className="flex gap-0 w-[87%]">
					<AppText variant="title">
						{reference.gender === 'women'
							? `${reference.model} - WMNS`
							: reference.model}
					</AppText>
					<View
						className="flex-row flex-wrap items-center gap-x-2"
						testID="item-brand"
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

						<Icon
							name="original-box"
							size={15}
							tone={hasOriginalBox ? 'primary' : 'ink-muted'}
							testID="original-box"
						/>
					</View>
				</View>

				{action}
			</View>

			<View className="flex gap-2">
				<View className="flex-row items-center w-full border-t-2 border-line">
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

				{item.pricePaid !== null && (
					<View
						testID="price-paid"
						className="flex-row flex-wrap items-center justify-between gap-x-2 bg-surface rounded-md py-1 px-2"
					>
						<AppText>{t('collection.fields.price_paid')}</AppText>
						<AppText variant="label-small">
							{formatPrice(item.pricePaid)}
						</AppText>
					</View>
				)}

				{item.note && (
					<View className="bg-surface/60 rounded-md p-2 mt-2">
						<Text className="font-open-sans-bold text-ink">
							{t('collection.fields.note')}
						</Text>
						<AppText>{item.note}</AppText>
					</View>
				)}

				<View
					style={{ height: DESCRIPTION_HEIGHT * fontScale }}
					testID="description"
					className="bg-surface/60 rounded-md p-2 mt-2"
				>
					<Text className="font-open-sans-bold text-ink">
						{t('collection.fields.description')}
					</Text>
					<ScrollView
						nestedScrollEnabled
						style={{ flex: 1, backgroundColor: colors.surface }}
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
		</ScrollView>
	);
}

type FactProps = { name: string; value: string; isLast?: boolean };

function Fact({ name, value, isLast = false }: FactProps) {
	return (
		<View
			className={`flex-col items-center p-2 gap-1 w-1/3 ${isLast ? '' : 'border-r-2 border-line'}`}
		>
			<AppText className="text-center">{name}</AppText>
			<AppText
				variant="title"
				className="text-center w-full"
				numberOfLines={1}
				adjustsFontSizeToFit
			>
				{value}
			</AppText>
		</View>
	);
}
