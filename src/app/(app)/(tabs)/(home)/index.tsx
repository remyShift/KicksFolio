import { useEffect } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { router } from 'expo-router';

import { useSheet } from '@/composition/item-sheet/sheet';
import { useMyProfile } from '@/modules/account';
import { pictureUrls, useItems } from '@/modules/collection';
import { FollowedFeed } from '@/modules/social';
import { isFirstTime } from '@/platform/first-time';
import { TAB_BUTTON_OVERHANG } from '@/ui/buttons/TabAddButton';
import { CollectionCard } from '@/ui/CollectionCard';
import { PageTitle } from '@/ui/PageTitle';
import { Title } from '@/ui/Title';

export default function Index() {
	const { t } = useTranslation();
	const { data: items } = useItems();
	const accountId = useMyProfile()?.id;
	const openSheet = useSheet(({ open }) => open);

	useEffect(() => {
		if (items?.length === 0 && accountId) {
			const timeoutId = setTimeout(async () => {
				if (await isFirstTime(`invitation_to_add_${accountId}`)) {
					openSheet({ name: 'waysToAdd' });
				}
			}, 1000);

			return () => clearTimeout(timeoutId);
		}
	}, [items, accountId, openSheet]);

	return (
		<View className="flex-1 bg-background">
			<ScrollView
				className="flex-1 mt-12"
				contentContainerStyle={{ paddingBottom: TAB_BUTTON_OVERHANG }}
				testID="home"
			>
				{/* The tall letters of the title would be cut at the very top. */}
				<View className="flex-1 gap-8 pt-4">
					<PageTitle content="KicksFolio" />
					<View className="flex-1 gap-4">
						<Title
							content={t('collection.pages.titles.collection')}
						/>
						<View className="flex-1 px-4">
							<CollectionCard
								pictureUrls={(items ?? []).map(
									(item) => pictureUrls(item)[0] ?? null
								)}
								total={items?.length ?? 0}
								onPress={() =>
									router.push('/(app)/(tabs)/profile')
								}
							/>
						</View>
					</View>

					<FollowedFeed
						onOpen={(collectorId) =>
							router.push(
								`/(app)/(tabs)/(home)/collector/${collectorId}`
							)
						}
						onBrowse={() => router.push('/(app)/(tabs)/search')}
					/>
				</View>
			</ScrollView>
		</View>
	);
}
