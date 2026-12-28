import { useEffect } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { router } from 'expo-router';

import PageTitle from '@/components/ui/text/PageTitle';
import Title from '@/components/ui/text/Title';
import { useSession } from '@/contexts/authContext';
import { pictureUrls, useItems } from '@/modules/collection';
import { FollowedFeed } from '@/modules/social';
import { useModalStore } from '@/store/useModalStore';
import { CollectionCard } from '@/ui/CollectionCard';

export default function Index() {
	const { t } = useTranslation();
	const { user } = useSession();
	const { data: items } = useItems();
	const { setModalStep, setIsVisible } = useModalStore();

	useEffect(() => {
		if (user && items?.length === 0) {
			const timeoutId = setTimeout(() => {
				setModalStep('index');
				setIsVisible(true);
			}, 1000);

			return () => clearTimeout(timeoutId);
		}
	}, [user, items, setModalStep, setIsVisible]);

	return (
		<View className="flex-1 bg-background">
			<ScrollView className="flex-1 mt-16">
				<View className="flex-1 gap-8">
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
							router.push(`/(app)/(tabs)/search/${collectorId}`)
						}
						onBrowse={() => router.push('/(app)/(tabs)/search')}
					/>
				</View>
			</ScrollView>
		</View>
	);
}
