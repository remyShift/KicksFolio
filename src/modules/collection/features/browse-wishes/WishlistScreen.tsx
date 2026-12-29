import { useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { FlashList } from '@shopify/flash-list';

import { usePreferences } from '@/platform/preferences/preferences';
import { AppText } from '@/ui/AppText';
import { BrandRail } from '@/ui/BrandRail';
import { PictureCard } from '@/ui/PictureCard';
import { useColors } from '@/ui/theme/use-colors';
import { Title } from '@/ui/Title';

import { groupByBrand } from '../../domain/group-by-brand';
import { sortByModel, type Wish } from '../../domain/wish';
import { DisplayToggle } from '../../shared/DisplayToggle';
import { useWishes } from '../../shared/use-wishes';
import { WishRow } from './WishRow';

type WishlistScreenProps = {
	/** `shown` is every wish on screen, in the order of the screen. */
	onOpen: (wish: Wish, shown: Wish[]) => void;
};

export function WishlistScreen({ onOpen }: WishlistScreenProps) {
	const colors = useColors();
	const { data, isError, refetch } = useWishes();
	const [refreshing, setRefreshing] = useState(false);

	const refresh = async () => {
		setRefreshing(true);
		await refetch();
		setRefreshing(false);
	};

	return (
		<View className="flex-1 bg-background">
			<ScrollView
				className="flex-1"
				testID="wishlist-scroll-view"
				refreshControl={
					<RefreshControl
						refreshing={refreshing}
						onRefresh={refresh}
						tintColor={colors.primary}
						colors={[colors.primary]}
						progressBackgroundColor={colors.surface}
						progressViewOffset={60}
					/>
				}
			>
				<View className="pt-32">
					{data && data.length > 0 && (
						<Wishes wishes={data} onOpen={onOpen} />
					)}
					{data?.length === 0 && <Notice name="empty" />}
					{!data && isError && <Notice name="loadFailed" />}
				</View>
			</ScrollView>
		</View>
	);
}

function Wishes({ wishes, onOpen }: WishlistScreenProps & { wishes: Wish[] }) {
	const { t } = useTranslation();
	const isList = usePreferences(({ displayMode }) => displayMode) === 'list';

	const sorted = useMemo(() => sortByModel(wishes), [wishes]);
	const groups = useMemo(
		() => groupByBrand(sorted, (wish) => wish.reference),
		[sorted]
	);
	const shown = isList ? sorted : groups.flatMap((group) => group.entries);

	const open = (wish: Wish) => onOpen(wish, shown);

	return (
		<>
			<View className="flex-row mb-8 items-center">
				<Title content={t('collection.pages.titles.wishlist')} />
				<DisplayToggle />
			</View>

			{!isList ? (
				groups.map((group) => (
					<BrandRail
						key={group.brand}
						brand={group.brand}
						entries={group.entries}
						keyOf={(wish) => wish.reference.id}
						renderCard={(wish) => (
							<PictureCard
								title={wish.reference.model}
								pictureUrl={
									wish.reference.imageUrl ?? undefined
								}
								isPictureWhole
								onPress={() => open(wish)}
							/>
						)}
					/>
				))
			) : (
				<FlashList
					data={sorted}
					keyExtractor={(wish) => wish.reference.id}
					renderItem={({ item }) => (
						<View className="bg-surface border-b border-line">
							<WishRow wish={item} onView={() => open(item)} />
						</View>
					)}
					ListHeaderComponent={
						<Text className="py-2 px-4 mb-2 text-lg font-semibold text-ink border-b border-line">
							{t('social.wishlist.total', {
								total: sorted.length,
							})}
						</Text>
					}
					contentContainerStyle={{ paddingBottom: 20 }}
					showsVerticalScrollIndicator={false}
					nestedScrollEnabled
				/>
			)}
		</>
	);
}

function Notice({ name }: { name: 'empty' | 'loadFailed' }) {
	const { t } = useTranslation();

	return (
		<View className="gap-8 items-center justify-center h-96 w-full">
			<Title content={t(`social.wishlist.${name}.title`)} isCentered />
			<AppText variant="body" className="text-center px-8">
				{t(`social.wishlist.${name}.description`)}
			</AppText>
		</View>
	);
}
