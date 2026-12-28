import type { ReactElement } from 'react';

import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import BrandTitle from '@/components/ui/text/BrandTitle';

const LOGOS: Record<string, number> = {
	nike: require('@/assets/images/brands/nike.png'),
	adidas: require('@/assets/images/brands/adidas.png'),
	jordan: require('@/assets/images/brands/jordan.png'),
	'new balance': require('@/assets/images/brands/newbalance.png'),
	asics: require('@/assets/images/brands/asics.png'),
	puma: require('@/assets/images/brands/puma.png'),
	reebok: require('@/assets/images/brands/reebok.png'),
	converse: require('@/assets/images/brands/converse.png'),
	vans: require('@/assets/images/brands/vans.png'),
};

type BrandRailProps<T> = {
	/** Null when the brand is unknown. */
	brand: string | null;
	entries: T[];
	keyOf: (entry: T) => string;
	renderCard: (entry: T) => ReactElement;
};

/** A brand and its cards, side by side. */
export function BrandRail<T>({
	brand,
	entries,
	keyOf,
	renderCard,
}: BrandRailProps<T>) {
	const { t } = useTranslation();

	return (
		<View className="pb-4">
			<BrandTitle
				content={brand ?? t('ui.labels.unknownBrand')}
				brandLogo={brand ? LOGOS[brand.toLowerCase()] : undefined}
			/>
			<FlatList
				horizontal
				data={entries}
				keyExtractor={keyOf}
				renderItem={({ item }) => renderCard(item)}
				showsHorizontalScrollIndicator={false}
				className="pl-2 py-2 pr-8"
				contentContainerStyle={{ gap: 20 }}
			/>
		</View>
	);
}
