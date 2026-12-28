import { useEffect, useMemo } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { router } from 'expo-router';

import MainButton from '@/components/ui/buttons/MainButton';
import CollectionCard from '@/components/ui/cards/CollectionCard';
import FollowingTitle from '@/components/ui/text/FollowingTitle';
import PageTitle from '@/components/ui/text/PageTitle';
import Title from '@/components/ui/text/Title';
import { useSession } from '@/contexts/authContext';
import { toLegacySneaker, useItems } from '@/modules/collection';
import { useModalStore } from '@/store/useModalStore';
import { sortUsersByLatestSneakerAddition } from '@/utils/userSorting';

export default function Index() {
	const { t } = useTranslation();
	const { user, followingUsers } = useSession();
	const { data: items } = useItems();
	const { setModalStep, setIsVisible } = useModalStore();

	const sortedFollowingUsers = useMemo(() => {
		if (!followingUsers) return null;
		return sortUsersByLatestSneakerAddition(followingUsers);
	}, [followingUsers]);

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
								userSneakers={items?.map(toLegacySneaker)}
								isOwnCollection={true}
							/>
						</View>
					</View>

					{sortedFollowingUsers && sortedFollowingUsers.length > 0 ? (
						<View className="flex-1 gap-4 pb-4">
							<View className="flex-1 gap-8">
								{sortedFollowingUsers.map((followingUser) => (
									<View
										className="flex-1 gap-2"
										key={followingUser.id}
									>
										<FollowingTitle
											content={followingUser.username}
											userAvatar={
												followingUser.profile_picture
											}
										/>
										<View className="flex-1 px-4">
											<CollectionCard
												isOwnCollection={false}
												userId={followingUser.id}
												userSneakers={
													followingUser.sneakers || []
												}
											/>
										</View>
									</View>
								))}
							</View>
						</View>
					) : (
						<View className="flex-1 gap-4 items-center justify-center pt-24">
							<Title
								content={t('search.noFollowingUsers')}
								isTextCenter={true}
							/>
							<MainButton
								content={t('search.buttons.browse')}
								onPressAction={() => {
									router.push('/(app)/(tabs)/search');
								}}
								backgroundColor="bg-primary"
							/>
						</View>
					)}
				</View>
			</ScrollView>
		</View>
	);
}
