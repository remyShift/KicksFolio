import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Image } from 'expo-image';

import Feather from '@expo/vector-icons/Feather';

import MainButton from '@/components/ui/buttons/MainButton';
import Title from '@/components/ui/text/Title';
import { CollectionCard } from '@/ui/CollectionCard';

import { type FollowedCollector, sortFeed } from '../../domain/feed';
import { useFollowed } from '../../shared/follow-queries';

type FollowedFeedProps = {
	onOpen: (collectorId: string) => void;
	/** Goes to find someone to follow. */
	onBrowse: () => void;
};

/** The collections of the people I follow. */
export function FollowedFeed({ onOpen, onBrowse }: FollowedFeedProps) {
	const { t } = useTranslation();
	const { data: followed, isError } = useFollowed();

	if (!followed) return isError ? <LoadFailed /> : null;

	if (followed.length === 0) {
		return (
			<View className="flex-1 gap-4 items-center justify-center pt-24">
				<Title
					content={t('search.noFollowingUsers')}
					isTextCenter={true}
				/>
				<MainButton
					content={t('search.buttons.browse')}
					onPressAction={onBrowse}
					backgroundColor="bg-primary"
				/>
			</View>
		);
	}

	return (
		<View className="flex-1 gap-8 pb-4">
			{sortFeed(followed).map((collector) => (
				<View className="flex-1 gap-2" key={collector.id}>
					<CollectorTitle collector={collector} />
					<View className="flex-1 px-4">
						<CollectionCard
							pictureUrls={collector.latestPictureUrls}
							total={collector.itemCount}
							onPress={() => onOpen(collector.id)}
						/>
					</View>
				</View>
			))}
		</View>
	);
}

function LoadFailed() {
	const { t } = useTranslation();

	return (
		<Text className="font-open-sans text-base text-center px-8 pt-24 text-gray-900">
			{t('social.error.feedFailed')}
		</Text>
	);
}

function CollectorTitle({
	collector: { username, pictureUrl },
}: {
	collector: FollowedCollector;
}) {
	return (
		<View className="w-full flex justify-center overflow-hidden">
			<Text className="font-syne-extrabold w-[200%] text-4xl text-primary opacity-15 absolute">
				{username.toUpperCase()}
			</Text>
			<View className="flex flex-row justify-between items-center px-6">
				<Text className="font-syne-extrabold text-lg leading-none text-gray-900">
					@{username}
				</Text>

				{pictureUrl ? (
					<Image
						source={pictureUrl}
						style={{
							width: 32,
							height: 32,
							borderRadius: 20,
							borderWidth: 1,
							borderColor: '#F27329',
						}}
						contentFit="contain"
						contentPosition="center"
						cachePolicy="memory-disk"
						transition={200}
					/>
				) : (
					<View className="w-8 h-8 bg-primary rounded-full items-center justify-center">
						<Feather name="user" size={14} color="white" />
					</View>
				)}
			</View>
		</View>
	);
}
