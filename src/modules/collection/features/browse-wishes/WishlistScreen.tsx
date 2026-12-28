import { useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { FlashList } from '@shopify/flash-list';

import SneakersCardByBrand from '@/components/screens/app/profile/displayState/card/SneakersCardByBrand';
import ToggleDisplayState from '@/components/ui/buttons/ToggleDisplayState';
import { useModalContext } from '@/components/ui/modals/SneakersModal/hooks/useModalContext';
import Title from '@/components/ui/text/Title';
import {
	useViewDisplayStateStore,
	ViewDisplayState,
} from '@/store/useViewDisplayStateStore';

import { sortByModel, type Wish } from '../../domain/wish';
import { useWishes } from '../../shared/use-wishes';
import { toLegacySneaker } from './to-legacy-sneaker';
import { WishRow } from './WishRow';

export function WishlistScreen() {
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
						tintColor="#FF6B6B"
						progressViewOffset={60}
					/>
				}
			>
				<View className="pt-32">
					{data && data.length > 0 && <Wishes wishes={data} />}
					{data?.length === 0 && <Notice name="empty" />}
					{!data && isError && <Notice name="loadFailed" />}
				</View>
			</ScrollView>
		</View>
	);
}

function Wishes({ wishes }: { wishes: Wish[] }) {
	const { t } = useTranslation();
	const { viewDisplayState } = useViewDisplayStateStore();
	const sorted = useMemo(() => sortByModel(wishes), [wishes]);
	const sneakers = useMemo(() => sorted.map(toLegacySneaker), [sorted]);
	const { openSneakerModal } = useModalContext({ contextSneakers: sneakers });

	return (
		<>
			<View className="flex-row mb-8 items-center">
				<Title content={t('collection.pages.titles.wishlist')} />
				<ToggleDisplayState />
			</View>

			{viewDisplayState === ViewDisplayState.Card ? (
				<SneakersCardByBrand
					sneakers={sneakers}
					onSneakerPress={openSneakerModal}
				/>
			) : (
				<FlashList
					data={sorted}
					keyExtractor={(wish) => wish.reference.id}
					renderItem={({ item }) => (
						<View className="bg-white border-b border-gray-100">
							<WishRow
								wish={item}
								onView={() =>
									openSneakerModal(toLegacySneaker(item))
								}
							/>
						</View>
					)}
					ListHeaderComponent={
						<Text className="py-2 px-4 mb-2 text-lg font-semibold border-b border-gray-200">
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
			<Title
				content={t(`social.wishlist.${name}.title`)}
				isTextCenter={true}
			/>
			<Text className="font-open-sans text-base text-center px-8 text-gray-900">
				{t(`social.wishlist.${name}.description`)}
			</Text>
		</View>
	);
}
